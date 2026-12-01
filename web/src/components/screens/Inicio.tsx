"use client";

import { useState } from "react";
import { ACTIVITIES } from "@/content/activities";
import { DIAGNOSTIC_QUESTIONS } from "@/content/diagnostic";
import { CONCEPTS, displayLabel, getConcept } from "@/domain/concepts";
import { conceptState, MASTERY_THRESHOLD } from "@/domain/progress";
import { BLOCK_SIZE, nextStep } from "@/tutor/session";
import type { Action, AppState } from "../appState";
import { neighborhood } from "../graphLayout";
import { ConceptMap } from "../ramo/ConceptMap";
import { MasteryBar } from "../ramo/MasteryMeter";
import { TutorChatWidget } from "../ramo/TutorChatWidget";

const MVP = CONCEPTS.filter((c) => c.inMvp);

/** Tela 1 — Início, diagnóstico, mapa e área de conversa. */
export function Inicio({ state, dispatch }: { state: AppState; dispatch: (a: Action) => void }) {
  const { session, diagnosticOpen, diagnosticAnswers } = state;
  const step = nextStep(session);
  const consolidated = MVP.filter((c) => session.scores[c.id] >= MASTERY_THRESHOLD).length;
  const firstTime = session.history.length === 0 && !session.diagnosticDone;
  const focus = step?.conceptId ?? null;
  const nearby = (focus ? neighborhood(focus) : MVP.map((c) => c.id)).filter((id) => getConcept(id).inMvp);

  const [chatOpen, setChatOpen] = useState(false);
  // O chat da tela inicial conversa sobre o próximo conceito recomendado, com o material dele.
  const chatConceptId = focus ?? "versionamento";
  const chatActivityId = ACTIVITIES.find((activity) => activity.conceptId === chatConceptId)?.id ?? ACTIVITIES[0].id;

  const answeredCount = DIAGNOSTIC_QUESTIONS.filter((q) => Boolean(diagnosticAnswers[q.id])).length;

  function handleDiagnosticSubmit() {
    dispatch({ type: "submitDiagnostic", now: Date.now() });
  }

  return (
    <main className="mx-auto box-border flex w-full max-w-[1320px] flex-col gap-6 px-6 py-8 sm:px-10">
      <div className="flex flex-col gap-1.5">
        <span className="rm-eyebrow">{firstTime ? "Primeira sessão" : "Sessão ativa"}</span>
        <h1 className="m-0 font-display text-[36px] leading-[42px] font-[650] tracking-[-0.02em]">
          {!step
            ? "Você consolidou os fundamentos de Git"
            : firstTime
              ? "Vamos aprender Git, um passo por vez"
              : `Seu próximo passo é ${displayLabel(getConcept(step.conceptId))}`}
        </h1>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Coluna Esquerda: Grafo de Conceitos + Domínio Estimado */}
        <div className="flex min-w-0 flex-col gap-6">
          <section className="rm-panel flex min-w-0 flex-col gap-4 p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="m-0 text-lg font-semibold">Seu mapa de conceitos</h2>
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
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "toggleFullMap" })}>
                {state.fullMap ? "Ver só o próximo passo" : "Ver mapa completo"}
              </button>
              {!session.diagnosticDone && !diagnosticOpen && (
                <button type="button" className="rm-btn" onClick={() => dispatch({ type: "openDiagnostic" })}>
                  Fazer diagnóstico inicial (5 perguntas)
                </button>
              )}
            </div>
          </section>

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

        {/* Coluna Direita: Diagnóstico (quando aberto) + Próximo Passo + Área de Conversa */}
        <div className="flex min-w-0 flex-col gap-6">
          {diagnosticOpen ? (
            <section className="rm-panel flex flex-col gap-4 border-2 border-accent/40 p-6" aria-label="Diagnóstico inicial">
              <div className="flex flex-col gap-1">
                <span className="rm-eyebrow text-accent!">Diagnóstico inicial</span>
                <h2 className="m-0 text-lg font-semibold">Avalie o que você já sabe de Git</h2>
                <p className="m-0 text-sm text-ink-muted">
                  Responda às 5 perguntas abaixo. Conceitos que você já domina serão marcados como aptos no grafo.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                {DIAGNOSTIC_QUESTIONS.map((q, idx) => (
                  <fieldset key={q.id} className="m-0 flex flex-col gap-2 rounded-xl border border-line bg-surface-sunk p-3.5">
                    <legend className="px-1 text-sm font-medium">
                      {idx + 1}. {q.prompt}
                    </legend>
                    {q.options.map((opt) => (
                      <label key={opt.id} className="flex cursor-pointer items-start gap-2 text-sm leading-5">
                        <input
                          type="radio"
                          name={q.id}
                          checked={diagnosticAnswers[q.id] === opt.id}
                          onChange={() => dispatch({ type: "answerDiagnostic", questionId: q.id, optionId: opt.id })}
                          className="mt-1"
                        />
                        <span>{opt.text}</span>
                      </label>
                    ))}
                  </fieldset>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-ink-muted">
                  {answeredCount} de {DIAGNOSTIC_QUESTIONS.length} respondidas
                </span>
                <button
                  type="button"
                  className="rm-btn rm-btn--primary"
                  disabled={answeredCount < DIAGNOSTIC_QUESTIONS.length}
                  onClick={handleDiagnosticSubmit}
                >
                  Concluir diagnóstico e atualizar mapa
                </button>
              </div>
            </section>
          ) : step ? (
            <section className="flex flex-col gap-3 rounded-2xl bg-accent-tint p-6">
              <span className="rm-eyebrow text-accent!">Próximo passo</span>
              <h2 className="m-0 font-display text-[26px] leading-8 font-[650]">{displayLabel(getConcept(step.conceptId))}</h2>
              <p className="m-0 max-w-[46ch] text-[15px] leading-6">{step.reason}</p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "begin" })}>
                  {session.presented.has(step.conceptId) ? "Continuar praticando" : "Estudar este conceito"}
                </button>
                <span className="text-[13px] text-ink-muted">
                  até {BLOCK_SIZE} exercícios
                </span>
              </div>
            </section>
          ) : (
            <section className="flex flex-col gap-3 rounded-2xl bg-accent-tint p-6">
              <span className="rm-eyebrow text-accent!">Tudo consolidado</span>
              <p className="m-0 text-[15px] leading-6">
                Os {MVP.length} conceitos desta versão estão com 80 ou mais.
              </p>
              <div>
                <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "end" })}>
                  Ver o resumo
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      <TutorChatWidget
        key={chatConceptId}
        open={chatOpen}
        onOpenChange={setChatOpen}
        topicLabel={displayLabel(getConcept(chatConceptId))}
        greeting={
          session.diagnosticDone
            ? `Olá! Eu sou o Ramo, seu tutor de Git. Seu mapa já está calibrado. Quer tirar alguma dúvida sobre ${displayLabel(getConcept(chatConceptId))} antes de começar?`
            : "Olá! Eu sou o Ramo, seu tutor de Git. Você pode fazer o diagnóstico inicial para calibrar seu mapa, explorar o grafo ou me perguntar uma dúvida antes de começar."
        }
        context={{
          conceptId: chatConceptId,
          lessonConceptId: chatConceptId,
          activityId: chatActivityId,
          attempts: 0,
          hintsUsed: 0,
          outcome: null,
          work: "",
          practiceStarted: false,
        }}
      />
    </main>
  );
}