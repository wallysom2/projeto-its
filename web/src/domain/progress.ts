// Liberação e estados dos conceitos no grafo (spec 01).
import { CONCEPTS, type ConceptId, effectivePrerequisites, getConcept } from "./concepts";

export const UNLOCK_THRESHOLD = 70;
export const DEVELOPING_THRESHOLD = 50;
export const MASTERY_THRESHOLD = 80;

export type Scores = Record<ConceptId, number>;

export type ConceptState = "em-breve" | "bloqueado" | "nao-pronto" | "em-desenvolvimento" | "apto";

export const STATE_LABEL: Record<ConceptState, string> = {
  "em-breve": "Em breve",
  bloqueado: "Bloqueado",
  "nao-pronto": "Não pronto",
  "em-desenvolvimento": "Em desenvolvimento",
  apto: "Apto para avançar",
};

export function initialScores(): Scores {
  return Object.fromEntries(CONCEPTS.map((c) => [c.id, 0])) as Scores;
}

export interface MissingPrerequisite {
  id: ConceptId;
  score: number;
}

/** Pré-requisitos do MVP que ainda estão abaixo do limiar de liberação. */
export function missingPrerequisites(id: ConceptId, scores: Scores): MissingPrerequisite[] {
  return effectivePrerequisites(id)
    .filter((p) => scores[p.id] < UNLOCK_THRESHOLD)
    .map((p) => ({ id: p.id, score: scores[p.id] }));
}

/** Liberação instantânea, só pelas pontuações atuais. */
export function meetsPrerequisites(id: ConceptId, scores: Scores): boolean {
  return getConcept(id).inMvp && missingPrerequisites(id, scores).length === 0;
}

/**
 * Atualiza o conjunto de conceitos liberados. Um conceito liberado não volta a ser
 * bloqueado (spec 01, regra 5).
 */
export function updateUnlocked(scores: Scores, unlocked: ReadonlySet<ConceptId>): Set<ConceptId> {
  const next = new Set(unlocked);
  for (const c of CONCEPTS) {
    if (meetsPrerequisites(c.id, scores)) next.add(c.id);
  }
  return next;
}

export function conceptState(id: ConceptId, scores: Scores, unlocked: ReadonlySet<ConceptId>): ConceptState {
  if (!getConcept(id).inMvp) return "em-breve";
  if (!unlocked.has(id) && !meetsPrerequisites(id, scores)) return "bloqueado";
  const score = scores[id];
  if (score >= MASTERY_THRESHOLD) return "apto";
  if (score >= DEVELOPING_THRESHOLD) return "em-desenvolvimento";
  return "nao-pronto";
}
