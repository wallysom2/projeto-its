// Modelo do aluno baseado em regras (briefing §4.4, spec 02).
import { type ConceptId, getConcept } from "./concepts";
import type { Scores } from "./progress";

export type EvidenceEvent =
  | "correct_no_hint"
  | "correct_one_hint"
  | "correct_many_hints"
  | "partial"
  | "error_first_try"
  | "error_after_help"
  | "help_request";

/**
 * Cada conceito do MVP tem só 2 ou 3 atividades distintas (D-018), então os valores devem
 * permitir que acertar, sem dica, todas as atividades disponíveis já alcance o limiar de
 * domínio (80): com 2 atividades, 2 × 40 = 80; com 3, o terceiro acerto só reforça a
 * estimativa até o teto de 100. Antes, eram necessários 6 acertos (dois blocos completos),
 * o que obrigava repetir as mesmas 2 ou 3 perguntas sem nenhuma pergunta nova (D-028).
 */
export const EVENT_DELTA: Record<EvidenceEvent, number> = {
  correct_no_hint: 40,
  correct_one_hint: 25,
  correct_many_hints: 15,
  partial: 15,
  error_first_try: -10,
  error_after_help: -5,
  help_request: 0,
};

export const EVENT_REASON: Record<EvidenceEvent, string> = {
  correct_no_hint: "você acertou sem dica",
  correct_one_hint: "você acertou depois de uma dica",
  correct_many_hints: "você acertou depois de duas ou mais dicas",
  partial: "sua resposta estava parcialmente correta",
  error_first_try: "a primeira tentativa, sem dica, não estava correta",
  error_after_help: "a resposta não estava correta depois de uma dica ou de outra tentativa",
  help_request: "pedir ajuda não altera a pontuação",
};

export interface EvidenceRecord {
  conceptId: ConceptId;
  activityId: string;
  event: EvidenceEvent;
  before: number;
  after: number;
  at: number;
}

export function clampScore(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/** Evento de um acerto, conforme o número de dicas abertas na atividade. */
export function correctEvent(hintsUsed: number): EvidenceEvent {
  if (hintsUsed <= 0) return "correct_no_hint";
  if (hintsUsed === 1) return "correct_one_hint";
  return "correct_many_hints";
}

/**
 * Evento de um erro. É `error_first_try` só na primeira verificação e sem dica aberta
 * (spec 02, regra 4).
 */
export function errorEvent(previousAttempts: number, hintsUsed: number): EvidenceEvent {
  return previousAttempts === 0 && hintsUsed === 0 ? "error_first_try" : "error_after_help";
}

export interface ApplyResult {
  scores: Scores;
  record: EvidenceRecord;
}

export function applyEvent(
  scores: Scores,
  conceptId: ConceptId,
  activityId: string,
  event: EvidenceEvent,
  at: number = Date.now(),
): ApplyResult {
  getConcept(conceptId); // lança erro explícito se o conceito não existir
  const delta = EVENT_DELTA[event];
  if (delta === undefined) throw new Error(`Evento desconhecido: ${event}`);

  const before = scores[conceptId];
  const after = clampScore(before + delta);
  return {
    scores: { ...scores, [conceptId]: after },
    record: { conceptId, activityId, event, before, after, at },
  };
}

/** Explicação em linguagem simples, ex.: "Commit: 35 → 75 (+40 porque você acertou sem dica)". */
export function explainRecord(record: EvidenceRecord): string {
  const concept = getConcept(record.conceptId);
  const label = concept.mvpLabel ?? concept.label;
  const delta = EVENT_DELTA[record.event];
  const sign = delta > 0 ? `+${delta}` : `${delta}`;
  const clamped = record.after - record.before !== delta ? ", limitado ao intervalo de 0 a 100" : "";
  return `${label}: ${record.before} → ${record.after} (${sign} porque ${EVENT_REASON[record.event]}${clamped})`;
}
