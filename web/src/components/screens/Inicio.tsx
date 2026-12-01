import { CONCEPTS, displayLabel, getConcept } from "@/domain/concepts";
import { conceptState, MASTERY_THRESHOLD } from "@/domain/progress";
import { BLOCK_SIZE, nextStep } from "@/tutor/session";
import type { Action, AppState } from "../appState";
import { neighborhood } from "../graphLayout";
import { ConceptMap } from "../ramo/ConceptMap";
import { MasteryBar } from "../ramo/MasteryMeter";

const MVP = CONCEPTS.filter((c) => c.inMvp);

/** Tela 1 — Início e mapa (docs/telas/index.html). */
export function Inicio({ state, dispatch }: { state: AppState; dispatch: (a: Action) => void }) {
  const { session } = state;
  const step = nextStep(session);
  const consolidated = MVP.filter((c) => session.scores[c.id] >= MASTERY_THRESHOLD).length;
  const firstTime = session.history.length === 0;
  const focus = step?.conceptId ?? null;
  const nearby = (focus ? neighborhood(focus) : MVP.map((c) => c.id)).filter((id) => getConcept(id).inMvp);

  return (
    <main className="mx-auto box-border flex w-full max-w-[1200px] flex-col gap-7 px-6 py-10 sm:px-10">
      <div className="flex flex-col gap-1.5">
        <span className="rm-eyebrow">{firstTime ? "Primeira sessão" : "Bem-vindo de volta"}</span>
        <h1 className="m-0 font-display text-[40px] leading-[44px] font-[650] tracking-[-0.02em]">
          {!step
            ? "Você consolidou os fundamentos de Git"
            : firstTime
              ? "Vamos aprender Git, um passo por vez"
              : `Seu próximo passo é ${displayLabel(getConcept(step.conceptId))}`}
        </h1>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="rm-panel flex min-w-0 flex-col gap-4 p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="m-0 text-lg font-semibold">Seu mapa</h2>
            <span className="text-[13px] text-ink-muted">
              {consolidated} de {MVP.length} conceitos consolidados
            </span>
          </div>
          <ConceptMap
            focus={focus}
            scores={session.scores}
            unlocked={session.unlocked}
            full={state.fullMap}
            selected={state.selectedConcept}
            onSelect={(conceptId) => dispatch({ type: "selectConcept", conceptId })}
            onRevisit={(conceptId) => dispatch({ type: "visitConcept", conceptId })}
          />
          <div>
            <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "toggleFullMap" })}>
              {state.fullMap ? "Ver só o próximo passo" : "Ver mapa completo"}
            </button>
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-6">
          {step ? (
            <section className="flex flex-col gap-3 rounded-2xl bg-accent-tint p-6">
              <span className="rm-eyebrow text-accent!">Próximo passo</span>
              <h2 className="m-0 font-display text-[28px] leading-8 font-[650]">{displayLabel(getConcept(step.conceptId))}</h2>
              <p className="m-0 max-w-[46ch] text-[15px] leading-6">{step.reason}</p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "begin" })} autoFocus>
                  {session.presented.has(step.conceptId) ? "Continuar praticando" : "Começar"}
                </button>
                <span className="text-[13px] text-ink-muted">
                  até {BLOCK_SIZE} exercícios
                  {session.presented.has(step.conceptId) ? "" : " · com apresentação"}
                </span>
              </div>
            </section>
          ) : (
            <section className="flex flex-col gap-3 rounded-2xl bg-accent-tint p-6">
              <span className="rm-eyebrow text-accent!">Tudo consolidado</span>
              <p className="m-0 text-[15px] leading-6">
                Os {MVP.length} conceitos desta versão estão com 80 ou mais. Branch, merge, remoto, GitFlow e git worktree chegam nas próximas versões.
              </p>
              <div>
                <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "end" })}>
                  Ver o resumo
                </button>
              </div>
            </section>
          )}

          <section className="rm-panel flex flex-col gap-3.5 p-6">
            <h2 className="m-0 text-lg font-semibold">Domínio estimado</h2>
            {nearby.map((id) => {
              const st = conceptState(id, session.scores, session.unlocked);
              const note = st === "bloqueado" ? "bloqueado" : st === "nao-pronto" && session.scores[id] === 0 ? "liberado" : undefined;
              return <MasteryBar key={id} label={displayLabel(getConcept(id))} value={session.scores[id]} note={note} />;
            })}
            <p className="m-0 text-xs text-ink-muted">A pontuação é uma estimativa feita a partir das suas respostas, não uma nota.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
