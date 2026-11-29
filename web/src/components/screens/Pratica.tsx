import { CONCEPT_INTROS } from "@/content/intros";
import type { Activity } from "@/content/types";
import { displayLabel, getConcept } from "@/domain/concepts";
import { correctValueNow, isLastOfBlock, isReviewing, reviewReason, reviewSuggestion } from "@/tutor/session";
import type { Action, AppState } from "../appState";
import { ChoiceOptions } from "../ramo/ChoiceOptions";
import { Feedback } from "../ramo/Feedback";
import { GitAreas } from "../ramo/GitAreas";
import { HintLadder } from "../ramo/HintLadder";
import { MasteryMeter } from "../ramo/MasteryMeter";
import { Terminal } from "../ramo/Terminal";

interface Props {
  state: AppState;
  activity: Activity;
  dispatch: (a: Action) => void;
}

/** Tela 3 — Prática (docs/telas/pratica.html). Também atende a revisão de tarefas de terminal. */
export function Pratica({ state, activity, dispatch }: Props) {
  const { session, evaluation, lastRecord } = state;
  const progress = session.current!;
  const concept = getConcept(activity.conceptId);
  const reviewing = isReviewing(session);
  const block = session.block;
  const review = state.reviewDismissed ? null : reviewSuggestion(session);
  const now = () => Date.now();
  const isTerminal = activity.kind === "terminal";

  const actions = progress.solved ? (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "next" })} autoFocus>
        {reviewing ? "Voltar ao exercício" : isLastOfBlock(session) ? "Voltar ao mapa" : "Próximo exercício"}
      </button>
    </div>
  ) : (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="rm-btn rm-btn--primary rm-btn--lg"
        disabled={activity.kind === "choice" && !state.selectedOption}
        onClick={() => dispatch({ type: "verify", now: now() })}
      >
        Verificar
      </button>
      {isTerminal && (
        <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "resetTerminal" })}>
          Reiniciar tarefa
        </button>
      )}
      <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "skip", now: now() })}>
        {reviewing ? "Pular e voltar ao exercício" : "Pular"}
      </button>
      {!reviewing && (
        <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "showPresentation" })}>
          Rever a apresentação
        </button>
      )}
    </div>
  );

  const reviewOffer = review && (
    <section className="flex flex-col gap-2 rounded-[10px] border border-area-stage bg-area-stage-tint px-4 py-3.5" role="status">
      <strong className="text-[15px]">Que tal um passo atrás?</strong>
      <p className="m-0 text-sm leading-[22px]">{reviewReason(session, review)} Depois você volta a este mesmo exercício.</p>
      <div className="flex flex-wrap gap-2 pt-1">
        <button type="button" className="rm-btn rm-btn--primary" onClick={() => dispatch({ type: "acceptReview", conceptId: review })}>
          Revisar {displayLabel(getConcept(review))}
        </button>
        <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "dismissReview" })}>
          Continuar tentando
        </button>
      </div>
    </section>
  );

  const hints = (
    <HintLadder
      hints={activity.hints}
      opened={progress.hintsUsed}
      worth={correctValueNow(progress)}
      disabled={progress.solved}
      onOpen={() => dispatch({ type: "hint", now: now() })}
    />
  );

  return (
    <main className="mx-auto box-border flex w-full max-w-[1200px] flex-col gap-5 px-6 pt-7 pb-10 sm:px-10">
      <section className="rm-panel flex flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 py-[18px]">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-1">
          <span className="rm-eyebrow">
            {reviewing ? `Revisão · ${displayLabel(concept)}` : block ? `Exercício ${block.exercise} de ${block.size}` : displayLabel(concept)}
          </span>
          <p className="m-0 text-lg leading-[27px] font-medium">{activity.prompt}</p>
          {reviewing && <p className="m-0 text-xs text-ink-muted">{progress.reason}</p>}
        </div>
        <div className="w-[220px]">
          <MasteryMeter label={displayLabel(concept)} value={session.scores[concept.id]} compact />
        </div>
      </section>

      {isTerminal ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(380px,1fr))] items-start gap-5">
          <div className="flex min-w-0 flex-col gap-5">
            <Terminal
              key={state.activityKey}
              title={state.repo.initialized ? "~/projeto (main)" : "~/projeto"}
              lines={state.lines}
              history={state.commands.map((c) => c.input)}
              enabled={!progress.solved}
              disabledMessage="tarefa concluída"
              onRun={(input) => dispatch({ type: "run", input })}
            />
            {evaluation && lastRecord && <Feedback evaluation={evaluation} record={lastRecord} />}
            {reviewOffer}
            {actions}
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <section className="rm-panel overflow-hidden">
              <div className="p-3">
                <GitAreas repo={state.repo} effects={state.effects} effectSeq={state.effectSeq} />
              </div>
              <div className={`rm-caption ${state.caption?.error ? "is-error" : ""}`} aria-live="polite">
                {state.caption ? (
                  <>
                    <code>{state.caption.command}</code>
                    <p>{state.caption.text}</p>
                  </>
                ) : (
                  <p className="text-ink-muted!">Cada comando aparece aqui como uma mudança nas áreas do Git.</p>
                )}
              </div>
            </section>
            {hints}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(380px,1fr))] items-start gap-5">
          <div className="flex min-w-0 flex-col gap-5">
            <section className="rm-panel flex flex-col gap-4 p-6">
              <ChoiceOptions
                activity={activity}
                selected={state.selectedOption}
                wrong={evaluation?.outcome === "error" ? state.selectedOption : null}
                solved={progress.solved}
                onSelect={(optionId) => dispatch({ type: "selectOption", optionId })}
              />
            </section>
            {evaluation && lastRecord && <Feedback evaluation={evaluation} record={lastRecord} />}
            {reviewOffer}
            {actions}
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <section className="flex flex-col gap-1.5 rounded-2xl bg-accent-tint px-6 py-5">
              <span className="rm-eyebrow text-accent!">Lembre</span>
              <p className="m-0 text-sm leading-[22px]">{CONCEPT_INTROS[concept.id]}</p>
            </section>
            {hints}
          </div>
        </div>
      )}
    </main>
  );
}
