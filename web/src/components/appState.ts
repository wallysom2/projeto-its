// Estado das telas da sessão (spec 05). Reducer puro: o horário vem nas ações.
import type { CommandEntry } from "@/content/types";
import { allPrerequisites, CONCEPTS, type ConceptId } from "@/domain/concepts";
import type { EvidenceRecord } from "@/domain/studentModel";
import { initialScores, MASTERY_THRESHOLD, updateUnlocked } from "@/domain/progress";
import { type Effect, run } from "@/simulator/commands";
import { emptyRepo, type RepoState } from "@/simulator/repo";
import { type Evaluation, evaluateChoice, evaluateTerminal } from "@/tutor/evaluate";
import {
  acceptReview,
  advance,
  applyDiagnostic,
  createSession,
  currentActivity,
  isReviewing,
  markPresented,
  newSession,
  openHint,
  recordSolvedCommands,
  type Session,
  skip,
  startBlock,
  startBlockForConcept,
  startReviewBlockForConcept,
  startWarmup,
  submit,
} from "@/tutor/session";
import { type Caption, captionFor } from "./captions";
import { type Change, diffRepo, planFor, type StagePlan } from "./stage/stageModel";
import type { TerminalLine } from "./ramo/Terminal";

export type Screen = "inicio" | "conceito" | "pratica" | "revisao" | "resumo";

/** Estado da tela de uma tarefa de terminal (guardado ao pausar o exercício para revisar). */
interface TerminalUi {
  repo: RepoState;
  lines: TerminalLine[];
  commands: CommandEntry[];
  caption: Caption | null;
  /** Palco animado do último comando (spec 06). */
  stage: { plan: StagePlan; changes: Change[] } | null;
}

/** Conceito recém-concluído, para mostrar um aviso de transição no início do chat do próximo. */
export interface PreviousConcept {
  conceptId: ConceptId;
  score: number;
}

export interface AppState extends TerminalUi {
  screen: Screen;
  session: Session;
  /** Muda a cada nova atividade (key para reiniciar componentes). */
  activityKey: number;
  nextLineId: number;
  effects: Effect[];
  effectSeq: number;
  /** Muda só quando o palco recebe um plano novo (ou é limpo); dispara a animação (spec 06). */
  stageSeq: number;
  selectedOption: string | null;
  evaluation: Evaluation | null;
  lastRecord: EvidenceRecord | null;
  reviewDismissed: boolean;
  /** Tela do exercício pausado durante a revisão. */
  paused: TerminalUi | null;
  // Tela inicial e diagnóstico
  selectedConcept: ConceptId | null;
  fullMap: boolean;
  diagnosticOpen: boolean;
  diagnosticAnswers: Record<string, string>;
  /** Mantém o questionário visível no chat ao avançar entre questões. */
  quizOpen: boolean;
  timeNoticeDismissed: boolean;
  /** O estudante pode desligar o pomodoro (relógio e lembrete de pausa); vem ligado por padrão. */
  pomodoroEnabled: boolean;
  /** Tempo de sessão já acumulado, em ms, só enquanto o pomodoro esteve ligado. */
  clockMs: number;
  /** Quando o relógio voltou a correr; null enquanto está parado (pomodoro desligado). */
  clockSince: number | null;
  /** Preenchido só na transição para um conceito novo (mostra um aviso no chat). */
  previousConcept: PreviousConcept | null;
}

export type Action =
  | { type: "startClock"; now: number }
  | { type: "loadTerminalDemo"; conceptId: "git-init-clone" | "git-add" | "branch"; now: number }
  | { type: "begin" }
  | { type: "openDiagnostic" }
  | { type: "answerDiagnostic"; questionId: string; optionId: string }
  | { type: "submitDiagnostic"; now: number }
  | { type: "openQuiz" }
  | { type: "closeQuiz" }
  | { type: "teachConcept"; conceptId: ConceptId }
  | { type: "practice" }
  | { type: "showPresentation" }
  | { type: "run"; input: string }
  | { type: "selectOption"; optionId: string }
  | { type: "verify"; now: number }
  | { type: "hint"; now: number }
  | { type: "next" }
  | { type: "skip"; now: number }
  | { type: "resetTerminal" }
  | { type: "acceptReview"; conceptId: ConceptId }
  | { type: "dismissReview" }
  | { type: "end" }
  | { type: "backToMap" }
  | { type: "newSession"; now: number }
  | { type: "restart"; now: number }
  | { type: "selectConcept"; conceptId: ConceptId }
  | { type: "toggleFullMap" }
  | { type: "dismissTimeNotice" }
  | { type: "visitConcept"; conceptId: ConceptId }
  | { type: "advanceToNextConcept" }
  | { type: "togglePomodoro"; now: number }
  | { type: "devJumpTo"; conceptId: ConceptId; now: number }
  | { type: "devAutoSolve"; now: number };

const WELCOME = "Digite os comandos da tarefa. help mostra os comandos; ↑ repete o anterior.";

/** Prepara a tela para a atividade atual da sessão (terminal limpo, sem feedback). */
function withActivity(state: AppState, session: Session, screen: Screen): AppState {
  const activity = currentActivity(session);
  const isTerminal = activity?.kind === "terminal";
  return {
    ...state,
    screen,
    session,
    activityKey: state.activityKey + 1,
    repo: isTerminal ? activity.initialState : emptyRepo(),
    lines: isTerminal ? [{ id: state.nextLineId, kind: "info", text: WELCOME }] : [],
    nextLineId: state.nextLineId + 1,
    commands: [],
    caption: null,
    stage: null,
    effects: [],
    effectSeq: state.effectSeq + 1,
    stageSeq: state.stageSeq + 1,
    selectedOption: null,
    evaluation: null,
    lastRecord: null,
    reviewDismissed: false,
    previousConcept: null,
  };
}

export function initialAppState(now = 0): AppState {
  return {
    screen: "inicio",
    session: createSession(now),
    activityKey: 0,
    repo: emptyRepo(),
    lines: [],
    commands: [],
    caption: null,
    stage: null,
    nextLineId: 0,
    effects: [],
    effectSeq: 0,
    stageSeq: 0,
    selectedOption: null,
    evaluation: null,
    lastRecord: null,
    reviewDismissed: false,
    paused: null,
    selectedConcept: null,
    fullMap: false,
    diagnosticOpen: false,
    diagnosticAnswers: {},
    quizOpen: false,
    timeNoticeDismissed: false,
    pomodoroEnabled: true,
    clockMs: 0,
    clockSince: now > 0 ? now : null,
    previousConcept: null,
  };
}

function startTutorSession(state: AppState, session: Session): AppState {
  // Em sessões seguintes, abre com a revisão rápida de conceitos já consolidados (D-036).
  if (!session.current && session.warmup.length > 0) {
    const warm = startWarmup(session);
    if (warm.current) return withActivity(state, warm, "revisao");
    return startTutorSession(state, { ...session, warmup: session.warmup.slice(1) });
  }
  const started = startBlock(session);
  if (!started.block) return withActivity(state, started, "resumo");
  return withActivity(state, markPresented(started, started.block.conceptId), "pratica");
}

/**
 * Conceito já consolidado (80+): "próxima questão" continua no mesmo conceito, para quem quer
 * chegar a 100. Trocar de conceito é uma escolha explícita no botão abaixo do mapa.
 */
function continueMastered(state: AppState, session: Session): AppState | null {
  const { block } = session;
  if (!block || isReviewing(session) || session.scores[block.conceptId] < MASTERY_THRESHOLD) return null;
  const started = startReviewBlockForConcept(session, block.conceptId);
  return started.current ? withActivity(state, started, "pratica") : null;
}

/** Depois de um acerto ou pulo: próximo exercício, volta do exercício pausado ou fim do bloco. */
function afterActivity(state: AppState, session: Session, wasReviewing: boolean): AppState {
  if (wasReviewing && state.paused) {
    return {
      ...state,
      screen: "pratica",
      session,
      ...state.paused,
      paused: null,
      activityKey: state.activityKey + 1,
      effects: [],
      effectSeq: state.effectSeq + 1,
      selectedOption: null,
      evaluation: null,
      lastRecord: null,
      reviewDismissed: false,
    };
  }
  if (!session.current) {
    // Bloco terminou: se o próximo passo for um conceito diferente, fecha o questionário e
    // avisa no chat qual conceito foi concluído (em vez de só trocar de assunto em silêncio).
    const previousConceptId = state.session.block?.conceptId;
    const started = startTutorSession(state, session);
    if (previousConceptId && started.session.block?.conceptId !== previousConceptId) {
      return {
        ...started,
        quizOpen: false,
        selectedConcept: null,
        previousConcept: { conceptId: previousConceptId, score: session.scores[previousConceptId] },
      };
    }
    return started;
  }
  return withActivity(state, session, "pratica");
}

export function reducer(state: AppState, action: Action): AppState {
  const { session } = state;
  const activity = currentActivity(session);
  const solved = session.current?.solved ?? false;

  switch (action.type) {
    case "startClock":
      if (session.startedAt !== 0) return state;
      return { ...state, session: { ...session, startedAt: action.now }, clockSince: state.pomodoroEnabled ? action.now : null };

    case "loadTerminalDemo": {
      if (process.env.NODE_ENV !== "development") return state;
      const currentId: ConceptId = action.conceptId;
      const currentIndex = CONCEPTS.findIndex((concept) => concept.id === currentId);
      const completed = CONCEPTS.slice(0, currentIndex).filter((concept) => concept.inMvp);
      const scores = initialScores();
      for (const concept of completed) scores[concept.id] = 85;
      scores[currentId] = 65;
      const unlocked = updateUnlocked(scores, new Set());
      const demoSession: Session = {
        ...createSession(action.now),
        scores,
        unlocked,
        startScores: { ...scores },
        startUnlocked: new Set(unlocked),
        presented: new Set(completed.map((concept) => concept.id)),
      };
      const started = startBlockForConcept(demoSession, currentId);
      if (!started.current || !started.block) return state;
      return withActivity({ ...state, quizOpen: true }, markPresented(started, currentId), "pratica");
    }

    case "begin": {
      if (state.screen !== "inicio") return state;
      return startTutorSession(state, session);
    }

    case "openDiagnostic":
      return state.screen === "inicio" ? { ...state, diagnosticOpen: true } : state;

    case "answerDiagnostic":
      return {
        ...state,
        diagnosticAnswers: { ...state.diagnosticAnswers, [action.questionId]: action.optionId },
      };

    case "submitDiagnostic": {
      const updated = applyDiagnostic(session, state.diagnosticAnswers, action.now);
      return {
        ...state,
        session: updated,
        diagnosticOpen: false,
      };
    }

    case "openQuiz":
      return state.screen === "pratica" ? { ...state, quizOpen: true } : state;

    // Autorregulação: o estudante escolhe quando abrir e quando fechar o questionário. A
    // atividade em andamento (tentativas, dicas, terminal) é guardada e volta ao reabrir.
    case "closeQuiz":
      return state.screen === "pratica" ? { ...state, quizOpen: false } : state;

    case "teachConcept": {
      if (state.screen !== "pratica" || !session.unlocked.has(action.conceptId)) return state;
      const started = startBlockForConcept(session, action.conceptId);
      if (!started.current || !started.block) return state;
      return withActivity(state, markPresented(started, action.conceptId), "pratica");
    }

    case "practice": {
      if (state.screen !== "conceito" || !session.block) return state;
      return { ...state, screen: "pratica", session: markPresented(session, session.block.conceptId) };
    }

    case "showPresentation":
      if (state.screen !== "pratica" || !session.block || isReviewing(session)) return state;
      return { ...state, screen: "conceito" };

    case "run": {
      if (activity?.kind !== "terminal" || solved) return state;
      const input = action.input;
      const result = run(state.repo, input);
      let id = state.nextLineId;
      const echoed: TerminalLine[] = [{ id: id++, kind: "input", text: input }];
      for (const line of result.lines) echoed.push({ id: id++, kind: line.kind, text: line.text });
      const cleared = result.effects.some((e) => e.type === "clear");
      return {
        ...state,
        repo: result.state,
        lines: cleared ? [] : [...state.lines, ...echoed],
        nextLineId: id,
        commands: input.trim() ? [...state.commands, { input, error: result.error }] : state.commands,
        caption: input.trim() ? captionFor(input, result) : state.caption,
        stage: input.trim() ? { plan: planFor(input, result, state.repo), changes: diffRepo(state.repo, result.state) } : state.stage,
        stageSeq: input.trim() ? state.stageSeq + 1 : state.stageSeq,
        effects: result.effects,
        effectSeq: state.effectSeq + 1,
      };
    }

    case "selectOption":
      if (activity?.kind !== "choice" || solved) return state;
      return { ...state, selectedOption: action.optionId };

    case "verify": {
      if (!activity || solved) return state;
      let evaluation: Evaluation;
      if (activity.kind === "choice") {
        if (!state.selectedOption) return state;
        evaluation = evaluateChoice(activity, state.selectedOption);
      } else {
        evaluation = evaluateTerminal(activity, { state: state.repo, commands: state.commands });
      }
      const result = submit(session, evaluation.outcome, action.now);
      let next = result.session;
      if (activity.kind === "terminal" && evaluation.outcome === "correct") {
        const gitCommands = state.commands.filter((c) => !c.error && /^\s*git\s/.test(c.input)).map((c) => c.input.trim());
        next = recordSolvedCommands(next, gitCommands);
      }
      return { ...state, session: next, evaluation, lastRecord: result.record };
    }

    case "hint":
      if (!activity || solved) return state;
      return { ...state, session: openHint(session, action.now) };

    case "next":
      if (!solved) return state;
      return continueMastered(state, session) ?? afterActivity(state, advance(session), isReviewing(session));

    case "skip": {
      if (!activity || solved) return state;
      const skipped = { ...session, skipped: [...session.skipped, { activityId: activity.id, at: action.now }] };
      return continueMastered(state, skipped) ?? afterActivity(state, skip(session, action.now), isReviewing(session));
    }

    case "resetTerminal": {
      if (activity?.kind !== "terminal" || solved) return state;
      return {
        ...state,
        repo: activity.initialState,
        lines: [{ id: state.nextLineId, kind: "info", text: "Tarefa reiniciada. As tentativas e dicas já usadas continuam valendo." }],
        nextLineId: state.nextLineId + 1,
        commands: [],
        caption: null,
        stage: null,
        effects: [],
        effectSeq: state.effectSeq + 1,
        stageSeq: state.stageSeq + 1,
      };
    }

    case "acceptReview": {
      if (!activity || solved || isReviewing(session)) return state;
      const paused: TerminalUi = { repo: state.repo, lines: state.lines, commands: state.commands, caption: state.caption, stage: state.stage };
      return { ...withActivity(state, acceptReview(session, action.conceptId), "revisao"), paused };
    }

    case "dismissReview":
      return { ...state, reviewDismissed: true };

    case "end":
      return { ...state, screen: "resumo" };

    case "backToMap": {
      const cleared = { ...session, block: null, current: null, resume: null };
      return { ...withActivity(state, cleared, "inicio"), paused: null, quizOpen: false };
    }

    case "newSession":
      return {
        ...startTutorSession(state, newSession(session, action.now)),
        paused: null,
        quizOpen: false,
        timeNoticeDismissed: false,
        clockMs: 0,
        clockSince: state.pomodoroEnabled ? action.now : null,
      };

    case "restart":
      return initialAppState(action.now);

    case "selectConcept":
      return { ...state, selectedConcept: state.selectedConcept === action.conceptId ? null : action.conceptId };

    case "toggleFullMap":
      return { ...state, fullMap: !state.fullMap };

    case "dismissTimeNotice":
      return { ...state, timeNoticeDismissed: true };

    case "visitConcept": {
      const started = startReviewBlockForConcept(session, action.conceptId);
      if (!started.current || !started.block) return state;
      return { ...withActivity(state, markPresented(started, action.conceptId), "pratica"), selectedConcept: null, quizOpen: false };
    }

    /** O estudante já consolidou o conceito atual (80+) e escolhe seguir, sem esperar o bloco terminar. */
    case "advanceToNextConcept": {
      if (state.screen !== "pratica" || !session.block || session.scores[session.block.conceptId] < MASTERY_THRESHOLD) return state;
      const previousConceptId = session.block.conceptId;
      const cleared = { ...session, block: null, current: null, resume: null };
      return {
        ...startTutorSession(state, cleared),
        quizOpen: false,
        selectedConcept: null,
        previousConcept: { conceptId: previousConceptId, score: session.scores[previousConceptId] },
      };
    }

    case "togglePomodoro": {
      // O tempo só conta com o pomodoro ligado: ao desligar, o relógio para; ao religar,
      // começa um ciclo novo, do zero.
      if (state.pomodoroEnabled) return { ...state, pomodoroEnabled: false, clockMs: 0, clockSince: null };
      return { ...state, pomodoroEnabled: true, clockMs: 0, clockSince: action.now, timeNoticeDismissed: false };
    }

    case "devJumpTo": {
      if (process.env.NODE_ENV !== "development") return state;
      const scores = { ...session.scores };
      for (const id of allPrerequisites(action.conceptId)) scores[id] = Math.max(scores[id], 85);
      const unlocked = updateUnlocked(scores, session.unlocked);
      const devSession: Session = { ...session, scores, unlocked };
      const started = startReviewBlockForConcept(devSession, action.conceptId);
      if (!started.current || !started.block) return state;
      return { ...withActivity(state, markPresented(started, action.conceptId), "pratica"), selectedConcept: null, quizOpen: true };
    }

    case "devAutoSolve": {
      if (process.env.NODE_ENV !== "development") return state;
      if (!activity || solved) return state;
      const evaluation: Evaluation = { outcome: "correct", checks: [], feedback: "Resolvido automaticamente (modo dev)." };
      const result = submit(session, "correct", action.now);
      return { ...state, session: result.session, evaluation, lastRecord: result.record };
    }
  }
}