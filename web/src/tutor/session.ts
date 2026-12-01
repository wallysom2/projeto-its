// Sessão do tutor: blocos de exercícios, dicas, avaliação, revisão de pré-requisito e
// resumo (specs 04 e 05). Funções puras: cada ação devolve uma nova sessão.
import { activitiesFor, getActivity } from "@/content/activities";
import type { Activity } from "@/content/types";
import { CONCEPTS, type ConceptId, displayLabel, effectivePrerequisites, getConcept } from "@/domain/concepts";
import { conceptState, initialScores, MASTERY_THRESHOLD, type Scores, updateUnlocked } from "@/domain/progress";
import {
  applyEvent,
  correctEvent,
  EVENT_DELTA,
  type EvidenceEvent,
  type EvidenceRecord,
  errorEvent,
} from "@/domain/studentModel";
import type { Outcome } from "./evaluate";

export const MAX_HINTS = 3;
export const BLOCK_SIZE = 3;
export const ERRORS_BEFORE_REVIEW = 3;
export const SESSION_MINUTES = 25;
/** Verificações sem acerto numa tarefa de terminal para liberar o caderno passo a passo (D-030). */
export const WALKTHROUGH_ATTEMPTS = 5;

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

export interface Block {
  conceptId: ConceptId;
  /** Número do exercício atual, de 1 a `size`. */
  exercise: number;
  size: number;
}

export interface Session {
  scores: Scores;
  unlocked: Set<ConceptId>;
  history: EvidenceRecord[];
  skipped: { activityId: string; at: number }[];
  completions: Record<string, number>;
  /** Atividade em andamento (exercício do bloco ou atividade de revisão). */
  current: ActivityProgress | null;
  block: Block | null;
  /** Conceitos cuja apresentação já foi vista. */
  presented: Set<ConceptId>;
  /** Exercício pausado enquanto o estudante revisa um pré-requisito (D-021). */
  resume: ActivityProgress | null;

  // Dados da sessão atual, para o resumo (spec 05).
  startedAt: number;
  startScores: Scores;
  startUnlocked: Set<ConceptId>;
  /** Posição no `history` em que a sessão atual começou. */
  historyStart: number;
  reviews: number;
  solvedCommands: string[];
}

const label = (id: ConceptId) => displayLabel(getConcept(id));

// ---------------------------------------------------------------------------
// Criação e escolha do próximo passo
// ---------------------------------------------------------------------------

export function createSession(now = 0): Session {
  const scores = initialScores();
  const unlocked = updateUnlocked(scores, new Set());
  return {
    scores,
    unlocked,
    history: [],
    skipped: [],
    completions: {},
    current: null,
    block: null,
    presented: new Set(),
    resume: null,
    startedAt: now,
    startScores: scores,
    startUnlocked: unlocked,
    historyStart: 0,
    reviews: 0,
    solvedCommands: [],
  };
}

const isCandidate = (session: Session, id: ConceptId) => {
  const state = conceptState(id, session.scores, session.unlocked);
  return state !== "em-breve" && state !== "bloqueado" && session.scores[id] < MASTERY_THRESHOLD;
};

/** Conceitos que podem receber um bloco, na ordem de recomendação (nível, depois tabela). */
export function candidateConcepts(session: Session): ConceptId[] {
  return CONCEPTS.map((c, index) => ({ c, index }))
    .filter(({ c }) => isCandidate(session, c.id))
    .sort((a, b) => a.c.level - b.c.level || a.index - b.index)
    .map(({ c }) => c.id);
}

/** Dentro do conceito: a atividade menos vezes concluída; em empate, a ordem definida. */
function pickActivity(session: Session, conceptId: ConceptId, avoid?: string): Activity {
  const activities = activitiesFor(conceptId);
  if (activities.length === 0) throw new Error(`Conceito sem atividades: ${conceptId}`);
  const pool = activities.length > 1 && avoid ? activities.filter((a) => a.id !== avoid) : activities;
  return pool.reduce((best, a) => ((session.completions[a.id] ?? 0) < (session.completions[best.id] ?? 0) ? a : best));
}

function normalReason(session: Session, conceptId: ConceptId): string {
  const prereqs = effectivePrerequisites(conceptId);
  const base = `Você está em ${label(conceptId)} (${session.scores[conceptId]}/100).`;
  if (prereqs.length === 0) return `${base} Este é o primeiro conceito do caminho.`;
  return `${base} Os pré-requisitos (${prereqs.map((p) => label(p.id)).join(", ")}) estão dominados e este é o próximo conceito do caminho.`;
}

export interface NextStep {
  conceptId: ConceptId;
  reason: string;
}

/** O conceito do próximo bloco, ou null quando o MVP foi concluído. */
export function nextStep(session: Session): NextStep | null {
  const [conceptId] = candidateConcepts(session);
  return conceptId ? { conceptId, reason: normalReason(session, conceptId) } : null;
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

/** Começa um bloco de exercícios no conceito do próximo passo. */
export function startBlock(session: Session): Session {
  const step = nextStep(session);
  if (!step) return { ...session, block: null, current: null };
  return startBlockForConcept(session, step.conceptId);
}

/** Começa um bloco de um conceito liberado que o estudante escolheu estudar. */
export function startBlockForConcept(session: Session, conceptId: ConceptId): Session {
  if (!isCandidate(session, conceptId)) return session;
  return {
    ...session,
    block: { conceptId, exercise: 1, size: BLOCK_SIZE },
    current: startActivity(pickActivity(session, conceptId), normalReason(session, conceptId)),
    resume: null,
  };
}

/**
 * Começa um bloco de revisão voluntária num conceito já liberado, mesmo que já esteja
 * consolidado (80+). Usado quando o estudante escolhe revisitar um conceito pelo mapa.
 */
export function startReviewBlockForConcept(session: Session, conceptId: ConceptId): Session {
  const state = conceptState(conceptId, session.scores, session.unlocked);
  if (state === "bloqueado" || state === "em-breve") return session;
  return {
    ...session,
    block: { conceptId, exercise: 1, size: BLOCK_SIZE },
    current: startActivity(pickActivity(session, conceptId), normalReason(session, conceptId)),
    resume: null,
  };
}

export function markPresented(session: Session, conceptId: ConceptId): Session {
  if (session.presented.has(conceptId)) return session;
  return { ...session, presented: new Set(session.presented).add(conceptId) };
}

export function currentActivity(session: Session): Activity | null {
  return session.current ? getActivity(session.current.activityId) : null;
}

export const isReviewing = (session: Session) => session.resume !== null;

// ---------------------------------------------------------------------------
// Avaliação e dicas
// ---------------------------------------------------------------------------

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

/** Quanto um acerto vale agora, dadas as dicas já abertas. */
export function correctValueNow(progress: ActivityProgress): number {
  return EVENT_DELTA[correctEvent(progress.hintsUsed)];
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

/** Registra os comandos de uma tarefa de terminal concluída, para o resumo. */
export function recordSolvedCommands(session: Session, commands: readonly string[]): Session {
  return { ...session, solvedCommands: [...session.solvedCommands, ...commands] };
}

// ---------------------------------------------------------------------------
// Avanço no bloco (D-020)
// ---------------------------------------------------------------------------

/** O bloco termina neste exercício (último do bloco ou conceito chegou a 80)? */
export function isLastOfBlock(session: Session): boolean {
  const { block } = session;
  if (!block) return true;
  return block.exercise >= block.size || session.scores[block.conceptId] >= MASTERY_THRESHOLD;
}

/**
 * Depois de um acerto ou pulo: volta ao exercício pausado (se era revisão), segue para o
 * próximo exercício do bloco ou encerra o bloco (`current` e `block` ficam null).
 */
export function advance(session: Session): Session {
  if (session.resume) return resumeExercise(session);
  const { block } = session;
  if (!block || isLastOfBlock(session)) return { ...session, block: null, current: null };
  const previous = session.current?.activityId;
  return {
    ...session,
    block: { ...block, exercise: block.exercise + 1 },
    current: startActivity(pickActivity(session, block.conceptId, previous), normalReason(session, block.conceptId)),
  };
}

/** Pula a atividade atual sem alterar a pontuação. Conta como exercício do bloco. */
export function skip(session: Session, now: number = Date.now()): Session {
  const { progress } = requireCurrent(session);
  return advance({ ...session, skipped: [...session.skipped, { activityId: progress.activityId, at: now }] });
}

// ---------------------------------------------------------------------------
// Revisão de pré-requisito (D-021)
// ---------------------------------------------------------------------------

/**
 * Pré-requisito sugerido para revisão: após 3 erros seguidos, o pré-requisito direto de
 * menor pontuação (D-021). Não exige que ele esteja abaixo de 80: como os blocos seguem a
 * ordem do caminho, os pré-requisitos já estão em 80 ou mais quando o estudante chega a um
 * conceito, e a revisão nunca apareceria.
 */
export function reviewSuggestion(session: Session): ConceptId | null {
  const progress = session.current;
  if (!progress || progress.solved || session.resume || progress.consecutiveErrors < ERRORS_BEFORE_REVIEW) return null;
  const weakest = effectivePrerequisites(getActivity(progress.activityId).conceptId).sort(
    (a, b) => session.scores[a.id] - session.scores[b.id],
  );
  return weakest[0]?.id ?? null;
}

export function reviewReason(session: Session, prerequisite: ConceptId): string {
  const progress = session.resume ?? requireCurrent(session).progress;
  const conceptId = getActivity(progress.activityId).conceptId;
  return `Sugerimos revisar ${label(prerequisite)} (${session.scores[prerequisite]}/100), que é base de ${label(conceptId)}.`;
}

/** O estudante aceitou a revisão: pausa o exercício e abre uma atividade do pré-requisito. */
export function acceptReview(session: Session, prerequisite: ConceptId): Session {
  const { progress } = requireCurrent(session);
  const reason = `Revisão de ${label(prerequisite)} (${session.scores[prerequisite]}/100), que é base de ${label(getActivity(progress.activityId).conceptId)}.`;
  return {
    ...session,
    resume: { ...progress, consecutiveErrors: 0 },
    current: startActivity(pickActivity(session, prerequisite), reason),
    reviews: session.reviews + 1,
  };
}

/** Volta ao exercício pausado, com as tentativas e dicas que ele já tinha. */
export function resumeExercise(session: Session): Session {
  if (!session.resume) return session;
  return { ...session, current: session.resume, resume: null };
}

/** Conceito do exercício pausado durante a revisão. */
export function pausedConcept(session: Session): ConceptId | null {
  return session.resume ? getActivity(session.resume.activityId).conceptId : null;
}

// ---------------------------------------------------------------------------
// Sessões e resumo (spec 05)
// ---------------------------------------------------------------------------

/** Começa uma nova sessão na mesma aba: mantém as pontuações, zera relógio e contagens. */
export function newSession(session: Session, now: number): Session {
  return {
    ...session,
    current: null,
    block: null,
    resume: null,
    startedAt: now,
    startScores: session.scores,
    startUnlocked: session.unlocked,
    historyStart: session.history.length,
    reviews: 0,
    solvedCommands: [],
  };
}

export interface SessionSummary {
  changes: { conceptId: ConceptId; before: number; after: number }[];
  unlockedNow: ConceptId[];
  exercises: number;
  hints: number;
  reviews: number;
  commands: string[];
  next: NextStep | null;
}

export function sessionSummary(session: Session): SessionSummary {
  const records = session.history.slice(session.historyStart);
  return {
    changes: CONCEPTS.filter((c) => session.scores[c.id] !== session.startScores[c.id]).map((c) => ({
      conceptId: c.id,
      before: session.startScores[c.id],
      after: session.scores[c.id],
    })),
    unlockedNow: CONCEPTS.filter((c) => session.unlocked.has(c.id) && !session.startUnlocked.has(c.id)).map((c) => c.id),
    exercises: records.filter((r) => r.event.startsWith("correct")).length,
    hints: records.filter((r) => r.event === "help_request").length,
    reviews: session.reviews,
    commands: session.solvedCommands,
    next: nextStep(session),
  };
}
