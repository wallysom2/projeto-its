import { getPresentation } from "@/content/presentations";
import type { ChoiceActivity } from "@/content/types";
import { displayLabel, getConcept } from "@/domain/concepts";
import { correctValueNow, ERRORS_BEFORE_REVIEW, pausedConcept } from "@/tutor/session";
import type { Action, AppState } from "../appState";
import { ChoiceOptions } from "../ramo/ChoiceOptions";
import { Feedback } from "../ramo/Feedback";
import { HintLadder } from "../ramo/HintLadder";

/**
 * Tela 4 — Revisão de pré-requisito (docs/telas/revisao.html). Também serve à revisão
 * rápida do começo de uma nova sessão (D-036), quando não há exercício pausado.
 */
export function Revisao({ state, activity, dispatch }: { state: AppState; activity: ChoiceActivity; dispatch: (a: Action) => void }) {
  const { session, evaluation, lastRecord } = state;
  const progress = session.current!;
  const prereq = activity.conceptId;
  const paused = pausedConcept(session);
  const warmup = paused === null;
  const prereqLabel = displayLabel(getConcept(prereq));
  const pausedLabel = paused ? displayLabel(getConcept(paused)) : "";
  const now = () => Date.now();

  return (
    <main className="mx-auto box-border flex w-full max-w-[1200px] flex-col gap-7 px-6 py-10 sm:px-10">
      <div className="flex flex-col gap-2">
        <span className="rm-eyebrow">{warmup ? "Revisão rápida" : "Um passo atrás"}</span>
        <h1 className="m-0 max-w-[24ch] font-display text-[40px] leading-[44px] font-[650] tracking-[-0.02em]">
          {warmup ? `Antes de começar, vamos relembrar ${prereqLabel}` : `Antes de seguir em ${pausedLabel}, vamos rever ${prereqLabel}`}
        </h1>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] items-start gap-6">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="rm-panel flex flex-col gap-4 p-6">
            <div className="flex flex-col gap-2">
              <span className="rm-eyebrow">Pergunta rápida</span>
              <p className="m-0 whitespace-pre-wrap text-lg leading-[27px] font-medium">{activity.prompt}</p>
            </div>
            <ChoiceOptions
              activity={activity}
              selected={state.selectedOption}
              wrong={evaluation?.outcome === "error" ? state.selectedOption : null}
              solved={progress.solved}
              onSelect={(optionId) => dispatch({ type: "selectOption", optionId })}
            />
          </section>
          {evaluation && lastRecord && <Feedback evaluation={evaluation} record={lastRecord} />}
          <div className="flex flex-wrap justify-between gap-2.5">
            {progress.solved ? (
              <span />
            ) : (
              <button type="button" className="rm-btn rm-btn--ghost rm-btn--lg" onClick={() => dispatch({ type: "skip", now: now() })}>
                {warmup ? "Pular esta revisão" : "Pular e voltar ao exercício"}
              </button>
            )}
            {progress.solved ? (
              <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "next" })} autoFocus>
                {warmup ? "Continuar" : "Voltar ao exercício"}
              </button>
            ) : (
              <button
                type="button"
                className="rm-btn rm-btn--primary rm-btn--lg"
                disabled={!state.selectedOption}
                onClick={() => dispatch({ type: "verify", now: now() })}
              >
                Responder
              </button>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <section className="rm-panel flex flex-col gap-3 p-6">
            <h2 className="m-0 text-base font-semibold">Por que estou vendo isto?</h2>
            {paused ? (
              <>
                <p className="m-0 text-sm leading-[22px]">
                  Nas últimas {ERRORS_BEFORE_REVIEW} tentativas em {pausedLabel}, a resposta não estava correta. Isso costuma acontecer quando a base,{" "}
                  {prereqLabel}, ainda não está firme.
                </p>
                <div className="flex flex-col gap-2.5 pt-1">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span>{prereqLabel}</span>
                    <span className="rm-state rm-state--high">{session.scores[prereq]} · revisar</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span>{pausedLabel}</span>
                    <span className="rm-state rm-state--mid">{session.scores[paused]} · pausado</span>
                  </div>
                </div>
                <p className="m-0 text-[13px] leading-5 text-ink-muted">
                  Sua pontuação de {pausedLabel} não cai por estar aqui. Depois desta revisão você volta ao mesmo exercício.
                </p>
              </>
            ) : (
              <>
                <p className="m-0 text-sm leading-[22px]">{progress.reason}</p>
                <div className="flex items-center justify-between gap-3 pt-1 text-sm">
                  <span>{prereqLabel}</span>
                  <span className="rm-state rm-state--high">{session.scores[prereq]} · consolidado</span>
                </div>
                <p className="m-0 text-[13px] leading-5 text-ink-muted">
                  Reencontrar um conceito depois de um tempo ajuda a fixá-lo. Se errar, a pontuação desce um pouco e o tutor sugere estudá-lo de novo.
                </p>
              </>
            )}
          </section>

          <section className="flex flex-col gap-1.5 rounded-2xl bg-accent-tint px-6 py-5">
            <span className="rm-eyebrow text-accent!">Lembrete</span>
            <p className="m-0 text-sm leading-[22px]">{getPresentation(prereq).summary}</p>
          </section>

          <HintLadder
            hints={activity.hints}
            opened={progress.hintsUsed}
            worth={correctValueNow(progress)}
            disabled={progress.solved}
            onOpen={() => dispatch({ type: "hint", now: now() })}
          />
        </div>
      </div>
    </main>
  );
}
