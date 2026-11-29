"use client";

import { useReducer } from "react";
import { CONCEPTS } from "@/domain/concepts";
import { currentActivity } from "@/tutor/session";
import { initialAppState, reducer } from "./appState";
import { ConceptGraph } from "./ConceptGraph";
import { RepoView } from "./RepoView";
import { Terminal } from "./Terminal";
import { TutorPanel } from "./TutorPanel";

export function TutorApp() {
  const [state, dispatch] = useReducer(reducer, undefined, initialAppState);
  const activity = currentActivity(state.session);
  const isTerminal = activity?.kind === "terminal";
  const terminalEnabled = isTerminal && !state.session.current?.solved;
  const history = state.commands.map((c) => c.input);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-3">
        <div>
          <h1 className="text-lg font-semibold">ITS de Git</h1>
          <p className="text-xs text-slate-400">Aprenda versionamento de código praticando num terminal simulado.</p>
        </div>
        <button
          type="button"
          onClick={() => dispatch({ type: "restart" })}
          className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
        >
          Recomeçar sessão
        </button>
      </header>

      <section aria-label="Seu progresso" className="border-b border-slate-800 px-6 py-4">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Seu progresso</h2>
        <ConceptGraph
          scores={state.session.scores}
          unlocked={state.session.unlocked}
          currentConcept={activity?.conceptId ?? null}
          selected={state.selectedConcept}
          onSelect={(conceptId) => dispatch({ type: "selectConcept", conceptId })}
        />
      </section>

      {activity ? (
        <main className="grid flex-1 grid-cols-1 gap-6 px-6 py-5 lg:grid-cols-[minmax(360px,1fr)_minmax(420px,1.25fr)]">
          <TutorPanel state={state} activity={activity} dispatch={dispatch} />
          <div className="flex flex-col gap-4">
            <Terminal
              key={state.activityKey}
              lines={state.lines}
              history={history}
              enabled={terminalEnabled}
              disabledMessage={
                isTerminal
                  ? "Tarefa concluída. Clique em Continuar."
                  : "Nesta atividade, responda no painel do tutor. O terminal será usado nos conceitos de comando."
              }
              onRun={(input) => dispatch({ type: "run", input })}
            />
            <RepoView repo={state.repo} effects={state.effects} effectSeq={state.effectSeq} dimmed={!isTerminal} />
          </div>
        </main>
      ) : (
        <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <h2 className="text-2xl font-semibold text-emerald-300">Você concluiu o MVP!</h2>
          <p className="max-w-lg text-slate-300">
            Todos os {CONCEPTS.filter((c) => c.inMvp).length} conceitos desta versão estão com pelo menos 80 pontos. Branch, merge,
            repositório remoto, GitFlow e git worktree chegam nas próximas versões.
          </p>
          <p className="text-sm text-slate-400">Evidências registradas nesta sessão: {state.session.history.length}.</p>
          <button
            type="button"
            onClick={() => dispatch({ type: "restart" })}
            className="rounded-md bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-sky-400"
          >
            Recomeçar
          </button>
        </main>
      )}
    </div>
  );
}
