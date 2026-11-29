// Sessão do tutor: seleção da próxima atividade, dicas, avaliação e recomendação de
// revisão (spec 04). Funções puras: cada ação devolve uma nova sessão.
import { activitiesFor, getActivity } from "@/content/activities";
import type { Activity } from "@/content/types";
import { CONCEPTS, type ConceptId, displayLabel, effectivePrerequisites, getConcept } from "@/domain/concepts";
import { conceptState, initialScores, MASTERY_THRESHOLD, type Scores, updateUnlocked } from "@/domain/progress";
import {
  applyEvent,
  correctEvent,
  type EvidenceEvent,
  type EvidenceRecord,
  errorEvent,
} from "@/domain/studentModel";
import type { Outcome } from "./evaluate";

export const MAX_HINTS = 3;
const ERRORS_BEFORE_REVIEW = 2;

export interface ActivityProgress {
  activityId: string;
  /** Verificações já feitas nesta atividade. */
  attempts: number;
  hintsUsed: number;
  partialGiven: boolean;
  consecutiveErrors: number;
  solved: boolean;
  /** Motivo da recomendação, mostrado ao estudante. */
  reason: string;
}

export interface Session {
  scores: Scores;
  unlocked: Set<ConceptId>;
  history: EvidenceRecord[];
  skipped: { activityId: string; at: number }[];
  completions: Record<string, number>;
  current: ActivityProgress | null;
  /** Conceito de revisão aceito pelo estudante; vale para a próxima atividade. */
  reviewTarget: ConceptId | null;
}

const label = (id: ConceptId) => displayLabel(getConcept(id));

const isCandidate = (session: Session, id: ConceptId) => {
  const state = conceptState(id, session.scores, session.unlocked);
  return state !== "em-breve" && state !== "bloqueado" && session.scores[id] < MASTERY_THRESHOLD;
};

/** Conceitos que podem receber atividade, na ordem de recomendação (nível, depois tabela). */
export function candidateConcepts(session: Session): ConceptId[] {
  return CONCEPTS.map((c, index) => ({ c, index }))
    .filter(({ c }) => isCandidate(session, c.id))
    .sort((a, b) => a.c.level - b.c.level || a.index - b.index)
    .map(({ c }) => c.id);
}

/** Dentro do conceito: a atividade menos vezes concluída; em empate, a ordem definida. */
function pickActivity(session: Session, conceptId: ConceptId): Activity {
  const activities = activitiesFor(conceptId);
  if (activities.length === 0) throw new Error(`Conceito sem atividades: ${conceptId}`);
  return activities.reduce((best, a) =>
    (session.completions[a.id] ?? 0) < (session.completions[best.id] ?? 0) ? a : best,
  );
}

function normalReason(session: Session, conceptId: ConceptId): string {
  const prereqs = effectivePrerequisites(conceptId);
  const base = `Você está em ${label(conceptId)} (${session.scores[conceptId]}/100).`;
  if (prereqs.length === 0) return `${base} Este é o primeiro conceito do caminho.`;
  return `${base} Os pré-requisitos (${prereqs.map((p) => label(p.id)).join(", ")}) estão dominados e este é o próximo conceito do caminho.`;
}

function startActivity(activity: Activity, reason: string): ActivityProgress {
  return {
    activityId: activity.id,
    attempts: 0,
    hintsUsed: 0,
    partialGiven: false,
    consecutiveErrors: 0,
    solved: false,
    reason,
  };
}

/** Escolhe a próxima atividade. `current` fica null quando o MVP foi concluído. */
export function selectNext(session: Session): Session {
  const review = session.reviewTarget;
  if (review) {
    const reason = `Revisão de ${label(review)} (${session.scores[review]}/100), que é base para o conceito em que você teve dificuldade.`;
    return { ...session, reviewTarget: null, current: startActivity(pickActivity(session, review), reason) };
  }
  const [conceptId] = candidateConcepts(session);
  if (!conceptId) return { ...session, current: null };
  return { ...session, current: startActivity(pickActivity(session, conceptId), normalReason(session, conceptId)) };
}

export function createSession(): Session {
  const scores = initialScores();
  const empty: Session = {
    scores,
    unlocked: updateUnlocked(scores, new Set()),
    history: [],
    skipped: [],
    completions: {},
    current: null,
    reviewTarget: null,
  };
  return selectNext(empty);
}

export function currentActivity(session: Session): Activity | null {
  return session.current ? getActivity(session.current.activityId) : null;
}

function requireCurrent(session: Session): { progress: ActivityProgress; activity: Activity } {
  if (!session.current) throw new Error("Não há atividade em andamento");
  return { progress: session.current, activity: getActivity(session.current.activityId) };
}

function record(session: Session, event: EvidenceEvent, now: number): { session: Session; record: EvidenceRecord } {
  const { activity } = requireCurrent(session);
  const result = applyEvent(session.scores, activity.conceptId, activity.id, event, now);
  return {
    session: {
      ...session,
      scores: result.scores,
      unlocked: updateUnlocked(result.scores, session.unlocked),
      history: [...session.history, result.record],
    },
    record: result.record,
  };
}

/** Abre a próxima dica. Gera `help_request` (0 ponto), que conta para o evento do acerto. */
export function openHint(session: Session, now: number = Date.now()): Session {
  const { progress } = requireCurrent(session);
  if (progress.solved || progress.hintsUsed >= MAX_HINTS) return session;
  const next = record(session, "help_request", now).session;
  return { ...next, current: { ...progress, hintsUsed: progress.hintsUsed + 1 } };
}

/** Qual evento uma verificação gera, dado o histórico da atividade (spec 02 e 04). */
export function eventFor(progress: ActivityProgress, outcome: Outcome): EvidenceEvent {
  if (outcome === "correct") return correctEvent(progress.hintsUsed);
  if (outcome === "partial") return progress.partialGiven ? "error_after_help" : "partial";
  return errorEvent(progress.attempts, progress.hintsUsed);
}

export interface SubmitResult {
  session: Session;
  event: EvidenceEvent;
  record: EvidenceRecord;
}

export function submit(session: Session, outcome: Outcome, now: number = Date.now()): SubmitResult {
  const { progress, activity } = requireCurrent(session);
  if (progress.solved) throw new Error("A atividade já foi concluída");

  const event = eventFor(progress, outcome);
  const applied = record(session, event, now);
  const isError = event === "error_first_try" || event === "error_after_help";
  const solved = outcome === "correct";

  const current: ActivityProgress = {
    ...progress,
    attempts: progress.attempts + 1,
    partialGiven: progress.partialGiven || event === "partial",
    consecutiveErrors: isError ? progress.consecutiveErrors + 1 : 0,
    solved,
  };
  const completions = solved
    ? { ...applied.session.completions, [activity.id]: (applied.session.completions[activity.id] ?? 0) + 1 }
    : applied.session.completions;

  return { session: { ...applied.session, current, completions }, event, record: applied.record };
}

/** Pula a atividade atual sem alterar a pontuação e escolhe outra. */
export function skip(session: Session, now: number = Date.now()): Session {
  const { progress } = requireCurrent(session);
  return selectNext({ ...session, skipped: [...session.skipped, { activityId: progress.activityId, at: now }] });
}

/**
 * Pré-requisito sugerido para revisão: após 2 erros seguidos, o pré-requisito direto de
 * menor pontuação, se estiver abaixo de 80.
 */
export function reviewSuggestion(session: Session): ConceptId | null {
  const progress = session.current;
  if (!progress || progress.solved || progress.consecutiveErrors < ERRORS_BEFORE_REVIEW) return null;
  const weak = effectivePrerequisites(getActivity(progress.activityId).conceptId)
    .filter((p) => session.scores[p.id] < MASTERY_THRESHOLD)
    .sort((a, b) => session.scores[a.id] - session.scores[b.id]);
  return weak[0]?.id ?? null;
}

export function reviewReason(session: Session, prerequisite: ConceptId): string {
  const conceptId = getActivity(requireCurrent(session).progress.activityId).conceptId;
  return `Sugerimos revisar ${label(prerequisite)} (${session.scores[prerequisite]}/100), que é base de ${label(conceptId)}.`;
}

/** O estudante aceitou a revisão: a próxima atividade será do pré-requisito. */
export function acceptReview(session: Session, prerequisite: ConceptId): Session {
  return selectNext({ ...session, reviewTarget: prerequisite });
}
