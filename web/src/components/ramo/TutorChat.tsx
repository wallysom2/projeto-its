"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { conceptStepLabel, displayLabel, getConcept, type ConceptId } from "@/domain/concepts";
import { CONCEPT_INTROS } from "@/content/intros";
import { getPresentation } from "@/content/presentations";
import { FormattedText } from "./FormattedText";
import { TutorChatWidget } from "./TutorChatWidget";

interface TutorContext {
  conceptId: ConceptId;
  concept: string;
  activityId: string;
  attempts: number;
  hintsUsed: number;
  outcome: "correct" | "partial" | "error" | null;
  work: string;
}

interface ChatTopic {
  id: ConceptId;
  label: string;
}

interface PreviousConcept {
  conceptId: ConceptId;
  score: number;
}

function milestoneMessage(previous: PreviousConcept, nextConceptId: ConceptId): string {
  const previousLabel = displayLabel(getConcept(previous.conceptId));
  const nextLabel = displayLabel(getConcept(nextConceptId));
  return `Você concluiu **${previousLabel}** (${previous.score}/100). Agora vamos para **${nextLabel}**.`;
}

function lessonMessage(conceptId: ConceptId): string {
  const presentation = getPresentation(conceptId);
  const parts = [
    `Vamos estudar ${displayLabel(getConcept(conceptId))}.`,
    CONCEPT_INTROS[conceptId],
    presentation.headline,
    presentation.summary,
    `O que muda: ${presentation.changes}.`,
    `O que não muda: ${presentation.unchanged}.`,
    presentation.syntax ? `Sintaxe: ${presentation.syntax}` : undefined,
    presentation.example ? `Exemplo:\n${presentation.example.content}` : undefined,
    `Para pensar: ${presentation.reflect}`,
    "Leia com calma e, se quiser, tire dúvidas no chat do tutor, no botão do canto da tela.",
  ];
  return parts.filter((part): part is string => Boolean(part)).join("\n\n");
}

interface Props {
  context: TutorContext;
  topics: ChatTopic[];
  activityPrompt: string;
  activityContent: ReactNode;
  hintsRemaining: number;
  hintWorth: number;
  practiceStarted: boolean;
  /** Abre o questionário do conceito atual; o botão fica só no fim da aula (D-036). */
  onStartQuiz: () => void;
  onHint: () => void;
  /** Todas as dicas oficiais da atividade; as `context.hintsUsed` primeiras já foram abertas. */
  hints: readonly string[];
  /** Preenchido só na transição para um conceito novo; mostra um aviso antes da aula guiada. */
  previousConcept?: PreviousConcept | null;
}

/**
 * Aula guiada e questionário na área principal; a conversa com o agente fica num botão
 * flutuante (TutorChatWidget) disponível durante toda a prática.
 */
export function TutorChat({
  context,
  topics,
  activityPrompt,
  activityContent,
  hintsRemaining,
  hintWorth,
  practiceStarted,
  onStartQuiz,
  onHint,
  hints,
  previousConcept,
}: Props) {
  const [reviewConceptId, setReviewConceptId] = useState<ConceptId | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const lessonConceptId = practiceStarted ? context.conceptId : reviewConceptId ?? context.conceptId;
  const lessonLabel = topics.find((topic) => topic.id === lessonConceptId)?.label ?? context.concept;
  const reviewing = lessonConceptId !== context.conceptId;
  const openedHints = hints.slice(0, context.hintsUsed);

  // Ao abrir o questionário, leva o estudante até a atividade (não ao montar a tela).
  const activityRef = useRef<HTMLElement>(null);
  const skipFirstScroll = useRef(true);
  useEffect(() => {
    if (skipFirstScroll.current) {
      skipFirstScroll.current = false;
      return;
    }
    if (practiceStarted) activityRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [practiceStarted]);

  return (
    <div className="flex w-full flex-col">
      <section className="rm-panel flex flex-col gap-4 p-4 sm:p-6" aria-labelledby="tutor-lesson-title">
        <header className="flex flex-col gap-1.5 border-b border-line pb-4">
          <span className="rm-eyebrow text-accent!">
            {reviewing ? `Revisão · você está em ${conceptStepLabel(context.conceptId)}` : "Aprendizagem guiada · Conceito atual"}
          </span>
          <h1 id="tutor-lesson-title" className="m-0 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {reviewing ? `Revisão: ${lessonLabel}` : conceptStepLabel(context.conceptId)}
          </h1>
          <p className="m-0 text-sm text-ink-muted">
            Leia o material da aula, tire dúvidas com o tutor no botão do canto da tela e faça o questionário quando estiver pronto.
          </p>
        </header>

        <div className="flex flex-col gap-3">
          {previousConcept && !reviewing && (
            <article className="w-full max-w-[78ch] rounded-2xl border border-success/30 bg-success-tint px-5 py-4" role="status">
              <span className="rm-eyebrow text-success!">Conceito concluído</span>
              <p className="m-0 mt-2 text-[15px] leading-7 text-ink">
                <FormattedText text={milestoneMessage(previousConcept, context.conceptId)} />
              </p>
            </article>
          )}

          <article
            className="w-full max-w-[78ch] rounded-2xl border border-accent/20 bg-accent-tint px-5 py-4 sm:px-6 sm:py-5"
            aria-label="Aula oficial do tutor"
          >
            <span className="rm-eyebrow text-accent!">Aula guiada · conteúdo oficial</span>
            <p className="m-0 mt-3 whitespace-pre-wrap text-[15px] leading-7 text-ink">
              <FormattedText text={lessonMessage(lessonConceptId)} />
            </p>
            {!practiceStarted && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-accent/20 pt-4">
                {reviewing ? (
                  <>
                    <span className="text-xs text-ink-muted">Esta é uma revisão. O questionário continua sendo de {context.concept}.</span>
                    <button type="button" className="rm-btn" onClick={() => setReviewConceptId(null)}>
                      Voltar para {context.concept}
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-xs text-ink-muted">Pronto para testar o que aprendeu?</span>
                    <button type="button" className="rm-btn rm-btn--primary" onClick={onStartQuiz}>
                      Fazer questionário
                    </button>
                  </>
                )}
              </div>
            )}
          </article>

          {!practiceStarted && (
            <div className="flex max-w-[78ch] flex-wrap items-center gap-3 rounded-xl bg-surface-sunk px-4 py-3 text-sm leading-6">
              <span className="min-w-0 flex-1">
                Ficou com dúvida? Pergunte ao tutor antes de fazer o questionário.
              </span>
              <button type="button" className="rm-btn" onClick={() => setChatOpen(true)}>
                Perguntar ao tutor
              </button>
            </div>
          )}

          {!practiceStarted && topics.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" aria-label="Etapas anteriores para revisão">
              <span className="text-xs text-ink-muted">Rever etapa anterior:</span>
              {topics.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  className="rm-btn rm-btn--ghost text-xs"
                  disabled={topic.id === lessonConceptId}
                  onClick={() => setReviewConceptId(topic.id)}
                >
                  {topic.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {practiceStarted && (
          <article
            ref={activityRef}
            className="flex w-full scroll-mt-4 flex-col gap-4 rounded-xl border border-line bg-surface-sunk p-4 sm:p-5"
            aria-label="Atividade do questionário"
          >
            <div className="flex flex-col gap-1">
              <span className="rm-eyebrow">Atividade do questionário</span>
              <p className="m-0 text-sm leading-6">{activityPrompt}</p>
            </div>
            {activityContent}

            {openedHints.length > 0 && (
              <ol className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Dicas abertas">
                {openedHints.map((hint, index) => (
                  <li key={index} className="rounded-lg border border-area-stage/40 bg-area-stage-tint px-4 py-3 text-sm leading-6">
                    <strong>Dica {index + 1}:</strong> {hint}
                  </li>
                ))}
              </ol>
            )}

            {hintsRemaining > 0 ? (
              <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
                <button type="button" className="rm-btn" onClick={onHint} disabled={context.outcome === "correct"}>
                  {context.hintsUsed === 0 ? "Preciso de uma dica" : "Preciso de outra dica"}
                </button>
                <span className="text-xs text-ink-muted">
                  {hintsRemaining} {hintsRemaining === 1 ? "dica disponível" : "dicas disponíveis"} · acerto agora vale +{hintWorth}
                </span>
              </div>
            ) : (
              <p className="m-0 text-xs text-ink-muted">As dicas desta atividade já foram usadas.</p>
            )}
          </article>
        )}
      </section>

      <TutorChatWidget
        key={lessonConceptId}
        open={chatOpen}
        onOpenChange={setChatOpen}
        topicLabel={lessonLabel}
        context={{
          conceptId: context.conceptId,
          lessonConceptId,
          activityId: context.activityId,
          attempts: context.attempts,
          hintsUsed: context.hintsUsed,
          outcome: context.outcome,
          work: context.work,
          practiceStarted,
        }}
      />
    </div>
  );
}
