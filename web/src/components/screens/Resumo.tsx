import { getPresentation } from "@/content/presentations";
import { displayLabel, getConcept } from "@/domain/concepts";
import { DEVELOPING_THRESHOLD, MASTERY_THRESHOLD } from "@/domain/progress";
import { sessionSummary } from "@/tutor/session";
import type { Action, AppState } from "../appState";

/** Cor do domínio no Ramo: abaixo de 50 neutro, 50–79 warning, 80+ accent. */
const meterColor = (v: number) => (v >= MASTERY_THRESHOLD ? "var(--accent)" : v >= DEVELOPING_THRESHOLD ? "var(--warning)" : "var(--ink-faint)");

/** Tela 5 — Fim da sessão (docs/telas/resumo.html). Também é a conclusão do MVP. */
export function Resumo({ state, dispatch }: { state: AppState; dispatch: (a: Action) => void }) {
  const summary = sessionSummary(state.session);
  const label = (id: Parameters<typeof getConcept>[0]) => displayLabel(getConcept(id));
  const done = summary.next === null;
  const consolidatedNow = summary.changes.find((c) => c.before < MASTERY_THRESHOLD && c.after >= MASTERY_THRESHOLD);
  const biggest = [...summary.changes].sort((a, b) => b.after - b.before - (a.after - a.before))[0];
  const reflectOn = biggest?.conceptId ?? summary.next?.conceptId;
  const now = () => Date.now();

  return (
    <main className="mx-auto box-border flex w-full max-w-[1200px] flex-col gap-7 px-6 py-10 sm:px-10">
      <div className="flex flex-col gap-2">
        <span className={`rm-eyebrow ${consolidatedNow ? "text-accent!" : ""}`}>
          {consolidatedNow ? `${label(consolidatedNow.conceptId)} · apto para avançar` : done ? "Fundamentos concluídos" : "Fim da sessão"}
        </span>
        <h1 className="m-0 max-w-[20ch] font-display text-[44px] leading-[48px] font-bold tracking-[-0.03em] sm:text-[52px] sm:leading-[56px]">
          {done
            ? "Você concluiu os fundamentos de Git"
            : summary.changes.length
              ? "Veja o que mudou hoje"
              : "Sessão encerrada"}
        </h1>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] items-start gap-6">
        <section className="rm-panel flex min-w-0 flex-col gap-[18px] p-6">
          <h2 className="m-0 text-lg font-semibold">O que mudou hoje</h2>
          {summary.changes.length === 0 && <p className="m-0 text-sm text-ink-muted">Nenhuma pontuação mudou nesta sessão.</p>}
          {summary.changes.map((c) => {
            const delta = c.after - c.before;
            return (
              <div key={c.conceptId} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold">{label(c.conceptId)}</span>
                  <span className="font-mono">
                    <span className="text-ink-muted">{c.before} →</span> <strong>{c.after}</strong>{" "}
                    <span className={`font-semibold ${delta >= 0 ? "text-success" : "text-danger"}`}>
                      {delta >= 0 ? `+${delta}` : delta}
                    </span>
                  </span>
                </div>
                <div className="relative h-2.5 rounded-full bg-surface-sunk" aria-hidden>
                  <div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{ width: `${c.after}%`, background: meterColor(c.after) }}
                  />
                  <div className="absolute inset-y-0 left-0 rounded-l-full bg-ink/25" style={{ width: `${Math.min(c.before, c.after)}%` }} />
                  <div className="absolute -top-[3px] h-4 w-0.5 bg-surface shadow-[0_0_0_1px_var(--line-strong)]" style={{ left: `${MASTERY_THRESHOLD}%` }} />
                </div>
              </div>
            );
          })}
          {summary.unlockedNow.map((id) => (
            <div key={id} className="flex items-center gap-2.5 rounded-[10px] bg-accent-tint px-3.5 py-3 text-sm">
              <span className="rm-refpill">{label(id)}</span>
              <span>foi liberado</span>
            </div>
          ))}
          <p className="m-0 text-xs leading-[18px] text-ink-muted">
            Estimativa feita a partir das respostas de hoje. Ela pode mudar se você errar depois.
          </p>
        </section>

        <section className="rm-panel flex min-w-0 flex-col gap-3.5 p-6">
          <h2 className="m-0 text-lg font-semibold">Como foi</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              [summary.exercises, summary.exercises === 1 ? "exercício" : "exercícios"],
              [summary.hints, summary.hints === 1 ? "dica usada" : "dicas usadas"],
              [summary.reviews, summary.reviews === 1 ? "revisão" : "revisões"],
            ].map(([n, text]) => (
              <div key={String(text)} className="flex flex-col gap-0.5 rounded-[10px] bg-surface-sunk p-3">
                <span className="font-display text-[28px] leading-8 font-[650]">{n}</span>
                <span className="text-xs text-ink-muted">{text}</span>
              </div>
            ))}
          </div>
          <div className="rm-term">
            <div className="rm-term-body min-h-0!">
              <div className="rm-term-line rm-term-line--muted"># comandos que você acertou</div>
              {summary.commands.length === 0 && <div className="rm-term-line rm-term-line--muted"># nenhuma tarefa de terminal nesta sessão</div>}
              {summary.commands.map((c, i) => (
                <div key={i} className="rm-term-line rm-term-line--cmd">
                  {c}
                </div>
              ))}
            </div>
          </div>
          {reflectOn && (
            <div className="flex flex-col gap-1.5 rounded-[10px] border border-line px-3.5 py-3">
              <span className="rm-eyebrow">Para pensar</span>
              <span className="text-sm leading-[22px]">{getPresentation(reflectOn).reflect}</span>
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-3 rounded-2xl bg-accent-tint p-6">
          <span className="rm-eyebrow text-accent!">{done ? "Tudo consolidado" : "Próxima sessão"}</span>
          {summary.next ? (
            <>
              <h2 className="m-0 font-display text-[28px] leading-8 font-[650]">{label(summary.next.conceptId)}</h2>
              <p className="m-0 text-[15px] leading-6">{getPresentation(summary.next.conceptId).summary}</p>
            </>
          ) : (
            <p className="m-0 text-[15px] leading-6">
              Você consolidou todos os conceitos do tutor. Pratique qualquer um de novo pelo mapa ou recomece do zero.
            </p>
          )}
          <div className="flex flex-wrap gap-2.5 pt-1">
            {done ? (
              <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "restart", now: now() })}>
                Recomeçar do zero
              </button>
            ) : (
              <>
                <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "newSession", now: now() })} autoFocus>
                  Nova sessão
                </button>
                <button type="button" className="rm-btn rm-btn--ghost rm-btn--lg" onClick={() => dispatch({ type: "backToMap" })}>
                  Voltar ao mapa
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
