// Estado da tela do tutor. Reducer puro: o horário vem nas ações.
import type { CommandEntry } from "@/content/types";
import type { ConceptId } from "@/domain/concepts";
import type { EvidenceRecord } from "@/domain/studentModel";
import { type Effect, run } from "@/simulator/commands";
import { emptyRepo, type RepoState } from "@/simulator/repo";
import { type Evaluation, evaluateChoice, evaluateTerminal } from "@/tutor/evaluate";
import {
  acceptReview,
  createSession,
  currentActivity,
  openHint,
  selectNext,
  type Session,
  skip,
  submit,
} from "@/tutor/session";
import type { TerminalLine } from "./Terminal";

export interface AppState {
  session: Session;
  /** Muda a cada nova atividade (usado como key para reiniciar componentes). */
  activityKey: number;
  repo: RepoState;
  lines: TerminalLine[];
  nextLineId: number;
  commands: CommandEntry[];
  effects: Effect[];
  effectSeq: number;
  selectedOption: string | null;
  evaluation: Evaluation | null;
  lastRecord: EvidenceRecord | null;
  reviewDismissed: boolean;
  selectedConcept: ConceptId | null;
}

export type Action =
  | { type: "run"; input: string }
  | { type: "selectOption"; optionId: string }
  | { type: "verify"; now: number }
  | { type: "hint"; now: number }
  | { type: "continue" }
  | { type: "skip"; now: number }
  | { type: "resetTerminal" }
  | { type: "acceptReview"; conceptId: ConceptId }
  | { type: "dismissReview" }
  | { type: "selectConcept"; conceptId: ConceptId }
  | { type: "restart" };

const WELCOME = "Digite os comandos da tarefa. Use help para ver os comandos e ↑ para repetir um comando.";

/** Prepara a tela para a atividade atual da sessão (terminal limpo, sem feedback). */
function withActivity(state: Omit<AppState, "session">, session: Session): AppState {
  const activity = currentActivity(session);
  const isTerminal = activity?.kind === "terminal";
  return {
    ...state,
    session,
    activityKey: state.activityKey + 1,
    repo: isTerminal ? activity.initialState : emptyRepo(),
    lines: isTerminal ? [{ id: state.nextLineId, kind: "info", text: WELCOME }] : [],
    nextLineId: state.nextLineId + 1,
    commands: [],
    effects: [],
    effectSeq: state.effectSeq + 1,
    selectedOption: null,
    evaluation: null,
    lastRecord: null,
    reviewDismissed: false,
  };
}

export function initialAppState(): AppState {
  const base = {
    activityKey: 0,
    repo: emptyRepo(),
    lines: [],
    nextLineId: 0,
    commands: [],
    effects: [],
    effectSeq: 0,
    selectedOption: null,
    evaluation: null,
    lastRecord: null,
    reviewDismissed: false,
    selectedConcept: null,
  };
  return withActivity(base, createSession());
}

export function reducer(state: AppState, action: Action): AppState {
  const activity = currentActivity(state.session);
  const solved = state.session.current?.solved ?? false;

  switch (action.type) {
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
      const result = submit(state.session, evaluation.outcome, action.now);
      return { ...state, session: result.session, evaluation, lastRecord: result.record };
    }

    case "hint":
      if (!activity || solved) return state;
      return { ...state, session: openHint(state.session, action.now) };

    case "continue":
      if (!solved) return state;
      return withActivity(state, selectNext(state.session));

    case "skip":
      if (!activity || solved) return state;
      return withActivity(state, skip(state.session, action.now));

    case "resetTerminal": {
      if (activity?.kind !== "terminal" || solved) return state;
      return {
        ...state,
        repo: activity.initialState,
        lines: [{ id: state.nextLineId, kind: "info", text: "Tarefa reiniciada. As tentativas e dicas já usadas continuam valendo." }],
        nextLineId: state.nextLineId + 1,
        commands: [],
        effects: [],
        effectSeq: state.effectSeq + 1,
      };
    }

    case "acceptReview":
      return withActivity(state, acceptReview(state.session, action.conceptId));

    case "dismissReview":
      return { ...state, reviewDismissed: true };

    case "selectConcept":
      return { ...state, selectedConcept: state.selectedConcept === action.conceptId ? null : action.conceptId };

    case "restart":
      return initialAppState();
  }
}
