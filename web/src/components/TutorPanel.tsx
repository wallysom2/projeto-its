"use client";

import { CONCEPT_INTROS } from "@/content/intros";
import type { Activity } from "@/content/types";
import { type ConceptId, displayLabel, getConcept } from "@/domain/concepts";
import { conceptState, STATE_LABEL } from "@/domain/progress";
import { explainRecord } from "@/domain/studentModel";
import { MAX_HINTS, reviewReason, reviewSuggestion } from "@/tutor/session";
import type { Action, AppState } from "./appState";

interface Props {
  state: AppState;
  activity: Activity;
  dispatch: (action: Action) => void;
}

const OUTCOME_STYLE = {
  correct: { title: "Correto!", box: "border-emerald-500/50 bg-emerald-500/10", text: "text-emerald-200" },
  partial: { title: "Parcialmente correto", box: "border-amber-500/50 bg-amber-500/10", text: "text-amber-200" },
  error: { title: "Ainda não", box: "border-rose-500/50 bg-rose-500/10", text: "text-rose-200" },
} as const;

const btn = "rounded-md px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40";

export function TutorPanel({ state, activity, dispatch }: Props) {
  const { session, evaluation, lastRecord, selectedOption } = state;
  const progress = session.current!;
  const concept = getConcept(activity.conceptId);
  const score = session.scores[concept.id];
  const conceptStatus = conceptState(concept.id, session.scores, session.unlocked);
  const review: ConceptId | null = state.reviewDismissed ? null : reviewSuggestion(session);
  const wrongOption = evaluation?.outcome === "error" ? selectedOption : null;
  const now = () => Date.now();

  return (
    <section aria-label="Tutor" className="flex flex-col gap-4">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">{displayLabel(concept)}</h2>
          <span className="rounded-full border border-slate-600 px-2 py-0.5 text-xs text-slate-300">
            {STATE_LABEL[conceptStatus]} · {score}/100
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} aria-label={`Domínio de ${displayLabel(concept)}`}>
          <div className="h-full rounded-full bg-sky-400 transition-all duration-500" style={{ width: `${score}%` }} />
        </div>
        <p className="text-xs text-slate-400">
          <span className="font-semibold text-slate-300">Por que esta atividade? </span>
          {progress.reason}
        </p>
      </header>

      <p className="rounded-md border border-slate-700 bg-slate-900/60 p-3 text-sm leading-relaxed text-slate-300">
        {CONCEPT_INTROS[concept.id]}
      </p>

      <div className="flex flex-col gap-3">
        <p className="font-medium text-slate-100">{activity.prompt}</p>

        {activity.kind === "choice" ? (
          <div role="radiogroup" aria-label="Alternativas" className="flex flex-col gap-2">
            {activity.options.map((o) => {
              const chosen = selectedOption === o.id;
              const isRight = progress.solved && o.id === activity.correctOptionId;
              const isWrong = wrongOption === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  disabled={progress.solved}
                  onClick={() => dispatch({ type: "selectOption", optionId: o.id })}
                  className={`rounded-md border px-3 py-2 text-left text-sm transition ${
                    isRight
                      ? "border-emerald-500 bg-emerald-500/15"
                      : isWrong
                        ? "border-rose-500 bg-rose-500/10"
                        : chosen
                          ? "border-sky-400 bg-sky-400/10"
                          : "border-slate-700 hover:border-slate-500"
                  } disabled:cursor-default`}
                >
                  <span className="mr-2 font-mono text-slate-500">{o.id.toUpperCase()})</span>
                  {o.text}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-slate-700 px-3 py-2 text-sm text-slate-400">
            <span>Use o terminal ao lado. Quando achar que terminou, clique em Verificar.</span>
            <button type="button" className={`${btn} border border-slate-600 text-slate-300 hover:bg-slate-800`} onClick={() => dispatch({ type: "resetTerminal" })} disabled={progress.solved}>
              Reiniciar tarefa
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {progress.solved ? (
          <button type="button" className={`${btn} bg-emerald-500 text-slate-950 hover:bg-emerald-400`} onClick={() => dispatch({ type: "continue" })} autoFocus>
            Continuar →
          </button>
        ) : (
          <>
            <button
              type="button"
              className={`${btn} bg-sky-500 text-slate-950 hover:bg-sky-400`}
              disabled={activity.kind === "choice" && !selectedOption}
              onClick={() => dispatch({ type: "verify", now: now() })}
            >
              Verificar
            </button>
            <button
              type="button"
              className={`${btn} border border-slate-600 text-slate-200 hover:bg-slate-800`}
              disabled={progress.hintsUsed >= MAX_HINTS}
              onClick={() => dispatch({ type: "hint", now: now() })}
            >
              Ver dica ({progress.hintsUsed}/{MAX_HINTS})
            </button>
            <button type="button" className={`${btn} text-slate-400 hover:text-slate-200`} onClick={() => dispatch({ type: "skip", now: now() })}>
              Pular
            </button>
          </>
        )}
      </div>

      {evaluation && lastRecord && (
        <div className={`rounded-md border p-3 text-sm ${OUTCOME_STYLE[evaluation.outcome].box}`} role="status" aria-live="polite">
          <p className={`font-semibold ${OUTCOME_STYLE[evaluation.outcome].text}`}>{OUTCOME_STYLE[evaluation.outcome].title}</p>
          {evaluation.feedback && <p className="mt-1 text-slate-200">{evaluation.feedback}</p>}
          {evaluation.checks.length > 0 && (
            <ul className="mt-1 flex flex-col gap-0.5">
              {evaluation.checks.map((c) => (
                <li key={c.description} className={c.passed ? "text-emerald-300" : "text-rose-300"}>
                  {c.passed ? "✔" : "✘"} {c.description}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-slate-300">{explainRecord(lastRecord)}</p>
          {!progress.solved && <p className="mt-1 text-xs text-slate-400">Tente de novo ou abra uma dica.</p>}
        </div>
      )}

      {progress.hintsUsed > 0 && (
        <ol className="flex flex-col gap-1.5" aria-label="Dicas">
          {activity.hints.slice(0, progress.hintsUsed).map((h, i) => (
            <li key={i} className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-100">
              <span className="font-semibold">Dica {i + 1}:</span> {h}
            </li>
          ))}
        </ol>
      )}

      {review && (
        <div className="rounded-md border border-violet-500/50 bg-violet-500/10 p-3 text-sm" role="status">
          <p className="font-semibold text-violet-200">Sugestão do tutor</p>
          <p className="mt-1 text-slate-200">{reviewReason(session, review)}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className={`${btn} bg-violet-500 text-white hover:bg-violet-400`} onClick={() => dispatch({ type: "acceptReview", conceptId: review })}>
              Revisar agora
            </button>
            <button type="button" className={`${btn} text-slate-300 hover:text-white`} onClick={() => dispatch({ type: "dismissReview" })}>
              Continuar tentando
            </button>
          </div>
        </div>
      )}

      {session.history.length > 0 && (
        <details className="text-xs text-slate-400">
          <summary className="cursor-pointer select-none">Histórico de evidências ({session.history.length})</summary>
          <ol className="mt-2 flex max-h-40 flex-col gap-0.5 overflow-y-auto">
            {[...session.history].reverse().map((r, i) => (
              <li key={session.history.length - i}>{explainRecord(r)}</li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
