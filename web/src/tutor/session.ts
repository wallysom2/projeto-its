// Sessão do tutor: blocos de exercícios, dicas, avaliação, revisão de pré-requisito e
// resumo (specs 04 e 05). Funções puras: cada ação devolve uma nova sessão.
import { activitiesFor, getActivity } from "@/content/activities";
import { DIAGNOSTIC_QUESTIONS } from "@/content/diagnostic";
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
  attempts: number;
  hintsUsed: number;
  partialGiven: boolean;
  consecutiveErrors: number;
  solved: boolean;
  reason: string;
}

export interface Block {
  conceptId: ConceptId;
  exercise: number;
  size: number;
}

export interface Session {
  scores: Scores;
  unlocked: Set<ConceptId>;
  history: EvidenceRecord[];
  skipped: { activityId: string; at: number }[];
  completions: Record<string, number>;
  current: ActivityProgress | null;
  block: Block | null;
  presented: Set<ConceptId>;
  resume: ActivityProgress | null;
  diagnosticDone: boolean;
  /** Número da sessão (1 = a primeira); "Nova sessão" soma 1. */
  sessionIndex: number;
  /** Em qual sessão cada conceito foi praticado pela última vez (revisão espaçada, D-036). */
  lastSeen: Partial<Record<ConceptId, number>>;
  /** Conceitos consolidados em sessões anteriores que abrem a sessão com uma revisão rápida. */
  warmup: ConceptId[];

  startedAt: number;
  startScores: Scores;
  startUnlocked: Set<ConceptId>;
  historyStart: number;
  reviews: number;
  solvedCommands: string[];
}

const label = (id: ConceptId) => displayLabel(getConcept(id));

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
    diagnosticDone: false,
    sessionIndex: 1,
    lastSeen: {},
    warmup: [],
    startedAt: now,
    startScores: scores,
    startUnlocked: unlocked,
    historyStart: 0,
    reviews: 0,
    solvedCommands: [],
  };
}

export function applyDiagnostic(
  session: Session,
  answers: Record<string, string>,
  now: number = Date.now(),
): Session {
  let scores = { ...session.scores };
  const diagnosticRecords: EvidenceRecord[] = [];

  for (const question of DIAGNOSTIC_QUESTIONS) {
    if (answers[question.id] === question.correctOptionId) {
      const applied = applyEvent(scores, question.conceptId, question.id, "diagnostic_pass", now);
      scores = applied.scores;
      diagnosticRecords.push(applied.record);
    }
  }

  const unlocked = updateUnlocked(scores, session.unlocked);
  return {
    ...session,
    scores,
    unlocked,
    history: [...session.history, ...diagnosticRecords],
    startScores: scores,
    startUnlocked: unlocked,
    historyStart: session.history.length + diagnosticRecords.length,
    diagnosticDone: true,
  };
}

const isCandidate = (session: Session, id: ConceptId) => {
  const state = conceptState(id, session.scores, session.unlocked);
  return state !== "em-breve" && state !== "bloqueado" && session.scores[id] < MASTERY_THRESHOLD;
};

export function candidateConcepts(session: Session): ConceptId[] {
  return CONCEPTS.map((c, index) => ({ c, index }))
    .filter(({ c }) => isCandidate(session, c.id))
    .sort((a, b) => a.c.level - b.c.level || a.index - b.index)
    .map(({ c }) => c.id);
}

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

export function startBlock(session: Session): Session {
  const step = nextStep(session);
  if (!step) return { ...session, block: null, current: null };
  return startBlockForConcept(session, step.conceptId);
}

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
      lastSeen: { ...session.lastSeen, [activity.conceptId]: session.sessionIndex },
    },
    record: result.record,
  };
}

export function openHint(session: Session, now: number = Date.now()): Session {
  const { progress } = requireCurrent(session);
  if (progress.solved || progress.hintsUsed >= MAX_HINTS) return session;
  const next = record(session, "help_request", now).session;
  return { ...next, current: { ...progress, hintsUsed: progress.hintsUsed + 1 } };
}

export function eventFor(progress: ActivityProgress, outcome: Outcome): EvidenceEvent {
  // Acertar só depois de errar vale menos: o estudante pode ter chegado ao certo por eliminação (D-034).
  if (outcome === "correct") return progress.attempts > 0 ? "correct_after_error" : correctEvent(progress.hintsUsed);
  if (outcome === "partial") return progress.partialGiven ? "error_after_help" : "partial";
  return errorEvent(progress.attempts, progress.hintsUsed);
}

export function correctValueNow(progress: ActivityProgress): number {
  return EVENT_DELTA[eventFor(progress, "correct")];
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

export function recordSolvedCommands(session: Session, commands: readonly string[]): Session {
  return { ...session, solvedCommands: [...session.solvedCommands, ...commands] };
}

export function isLastOfBlock(session: Session): boolean {
  const { block } = session;
  if (!block) return true;
  return block.exercise >= block.size || session.scores[block.conceptId] >= MASTERY_THRESHOLD;
}

export function advance(session: Session): Session {
  if (session.resume) return resumeExercise(session);
  if (!session.block && session.current && session.warmup[0] === getActivity(session.current.activityId).conceptId) {
    return { ...session, current: null, warmup: session.warmup.slice(1) };
  }
  const { block } = session;
  if (!block || isLastOfBlock(session)) return { ...session, block: null, current: null };
  const previous = session.current?.activityId;
  return {
    ...session,
    block: { ...block, exercise: block.exercise + 1 },
    current: startActivity(pickActivity(session, block.conceptId, previous), normalReason(session, block.conceptId)),
  };
}

export function skip(session: Session, now: number = Date.now()): Session {
  const { progress } = requireCurrent(session);
  return advance({ ...session, skipped: [...session.skipped, { activityId: progress.activityId, at: now }] });
}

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

export function resumeExercise(session: Session): Session {
  if (!session.resume) return session;
  return { ...session, current: session.resume, resume: null };
}

export function pausedConcept(session: Session): ConceptId | null {
  return session.resume ? getActivity(session.resume.activityId).conceptId : null;
}

export const WARMUP_SIZE = 2;

/** Conceitos consolidados em sessões anteriores, os menos vistos primeiro, que têm questão de múltipla escolha. */
export function dueReviews(session: Session, sessionIndex: number): ConceptId[] {
  return CONCEPTS.map((c, index) => ({ c, index }))
    .filter(
      ({ c }) =>
        c.inMvp &&
        session.scores[c.id] >= MASTERY_THRESHOLD &&
        (session.lastSeen[c.id] ?? 0) < sessionIndex &&
        activitiesFor(c.id).some((a) => a.kind === "choice"),
    )
    .sort((a, b) => (session.lastSeen[a.c.id] ?? 0) - (session.lastSeen[b.c.id] ?? 0) || a.index - b.index)
    .slice(0, WARMUP_SIZE)
    .map(({ c }) => c.id);
}

/** Abre a próxima questão da revisão rápida do começo da sessão (D-036), se houver. */
export function startWarmup(session: Session): Session {
  const [conceptId] = session.warmup;
  if (!conceptId) return session;
  const pool = activitiesFor(conceptId).filter((a) => a.kind === "choice");
  if (pool.length === 0) return session;
  const activity = pool.reduce((best, a) => ((session.completions[a.id] ?? 0) < (session.completions[best.id] ?? 0) ? a : best));
  const reason = `Revisão rápida de ${label(conceptId)} (${session.scores[conceptId]}/100): você consolidou este conceito numa sessão anterior.`;
  return { ...session, block: null, resume: null, current: startActivity(activity, reason) };
}

/** Começa uma nova sessão na mesma aba: mantém as pontuações, zera relógio e contagens. */
export function newSession(session: Session, now: number): Session {
  const sessionIndex = session.sessionIndex + 1;
  return {
    ...session,
    current: null,
    block: null,
    resume: null,
    sessionIndex,
    warmup: dueReviews(session, sessionIndex),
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
