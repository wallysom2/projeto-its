"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { conceptStepLabel, displayLabel, getConcept, type ConceptId } from "@/domain/concepts";
import { CONCEPT_INTROS } from "@/content/intros";
import { getPresentation } from "@/content/presentations";

const MAX_MESSAGE_LENGTH = 1200;

interface TutorContext {
  conceptId: ConceptId;
  lessonConceptId?: ConceptId;
  concept: string;
  activityId: string;
  attempts: number;
  hintsUsed: number;
  outcome: "correct" | "partial" | "error" | null;
  work: string;
  practiceStarted?: boolean;
}

interface ChatTopic {
  id: ConceptId;
  label: string;
}

interface Message {
  role: "user" | "model";
  text: string;
  local?: boolean;
  /** Aviso de transição de conceito (não é "aula oficial" nem conversa). */
  milestone?: boolean;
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
    "Leia com calma e, se quiser, me pergunte sobre este assunto. Quando se sentir pronto, clique em Fazer questionário logo abaixo.",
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
  onStartQuiz: () => void;
  onHint: () => void;
  nextHint: string;
  /** Preenchido só na transição para um conceito novo; mostra um aviso antes da aula guiada. */
  previousConcept?: PreviousConcept | null;
}

function isReplyResult(value: unknown): value is { reply: string } {
  return typeof value === "object" && value !== null && "reply" in value && typeof value.reply === "string";
}

/** Exibe a formatação Markdown simples do modelo sem interpretar HTML. */
function formatInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index} className="rounded bg-black/10 px-1 py-0.5 text-[0.92em]">{part.slice(1, -1)}</code>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function FormattedText({ text }: { text: string }) {
  return <>{text.split("\n").map((line, index) => <span key={index}>{index > 0 && <br />}{formatInline(line)}</span>)}</>;
}

function MessageBubble({
  message,
  showStartQuizButton,
  onStartQuiz,
}: {
  message: Message;
  showStartQuizButton?: boolean;
  onStartQuiz?: () => void;
}) {
  if (message.milestone) {
    return (
      <article
        className="w-full max-w-[78ch] self-start rounded-2xl border border-success/30 bg-success-tint px-5 py-4"
        role="status"
      >
        <span className="rm-eyebrow text-success!">Conceito concluído</span>
        <p className="m-0 mt-2 text-[15px] leading-7 text-ink"><FormattedText text={message.text} /></p>
      </article>
    );
  }
  if (message.local) {
    return (
      <article
        className="w-full max-w-[78ch] self-start rounded-2xl border border-accent/20 bg-accent-tint px-5 py-4 sm:px-6 sm:py-5"
        aria-label="Aula oficial do tutor"
      >
        <span className="rm-eyebrow text-accent!">Aula guiada · conteúdo oficial</span>
        <p className="m-0 mt-3 whitespace-pre-wrap text-[15px] leading-7 text-ink"><FormattedText text={message.text} /></p>
        {showStartQuizButton && onStartQuiz && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-accent/20 pt-4">
            <span className="text-xs text-ink-muted">Pronto para testar o que aprendeu?</span>
            <button type="button" className="rm-btn rm-btn--primary" onClick={onStartQuiz}>
              Fazer questionário
            </button>
          </div>
        )}
      </article>
    );
  }
  return (
    <p
      className={`m-0 max-w-[78ch] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-6 ${
        message.role === "user" ? "self-end bg-accent text-white" : "self-start bg-surface-sunk"
      }`}
    >
      <FormattedText text={message.text} />
    </p>
  );
}

async function requestTutor(
  message: string,
  mode: "teach" | "chat",
  history: Message[],
  context: TutorContext,
): Promise<string> {
  const response = await fetch("/api/tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      mode,
      history: history.filter((item) => !item.local).slice(-8).map(({ role, text }) => ({ role, text })),
      context,
    }),
  });
  const result: unknown = await response.json();
  if (!response.ok) {
    const error =
      typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
        ? result.error
        : "Não foi possível obter uma resposta do tutor.";
    throw new Error(error);
  }
  if (!isReplyResult(result)) throw new Error("O tutor retornou uma resposta inválida. Tente novamente.");
  return result.reply;
}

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
  nextHint,
  previousConcept,
}: Props) {
  const [reviewConceptId, setReviewConceptId] = useState<ConceptId | null>(null);
  const lessonConceptId = practiceStarted ? context.conceptId : reviewConceptId ?? context.conceptId;
  const lessonContext: TutorContext = {
    ...context,
    lessonConceptId,
    concept: topics.find((topic) => topic.id === lessonConceptId)?.label ?? context.concept,
  };
  const [messages, setMessages] = useState<Message[]>(() => {
    const lesson: Message = { role: "model", text: lessonMessage(context.conceptId), local: true };
    if (!previousConcept) return [lesson];
    const milestone: Message = { role: "model", text: milestoneMessage(previousConcept, context.conceptId), milestone: true };
    return [milestone, lesson];
  });
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const remaining = MAX_MESSAGE_LENGTH - input.length;

  const [quizAnchor, setQuizAnchor] = useState<number | null>(() => (practiceStarted ? 1 : null));
  const [wasPracticeStarted, setWasPracticeStarted] = useState(practiceStarted);
  if (practiceStarted !== wasPracticeStarted) {
    setWasPracticeStarted(practiceStarted);
    setQuizAnchor(practiceStarted ? messages.length : null);
  }

  const skipFirstScroll = useRef(true);
  useEffect(() => {
    if (skipFirstScroll.current) {
      skipFirstScroll.current = false;
      return;
    }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading, practiceStarted]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || text.length > MAX_MESSAGE_LENGTH || loading) return;

    const previousMessages = messages;
    const userMessage: Message = { role: "user", text };
    setMessages([...previousMessages, userMessage]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const reply = await requestTutor(text, "chat", previousMessages, { ...lessonContext, practiceStarted });
      setMessages((current) => [...current, { role: "model", text: reply }]);
    } catch (reason) {
      setMessages(previousMessages);
      setInput(text);
      const message = reason instanceof Error ? reason.message : "Falha inesperada ao conversar com o tutor.";
      setError(
        message.toLowerCase().includes("cota")
          ? "O tutor de conversa está sem cota no momento. O conteúdo e o questionário continuam disponíveis; tente perguntar novamente mais tarde."
          : message,
      );
    } finally {
      setLoading(false);
    }
  }

  async function reviewTopic(topic: ChatTopic) {
    if (loading || practiceStarted) return;
    setReviewConceptId(topic.id);
    setMessages([{ role: "model", text: lessonMessage(topic.id), local: true }]);
    setInput("");
    setError(null);
  }

  function requestHint() {
    if (loading || hintsRemaining === 0) return;
    const hintText = `Preciso de uma dica.`;
    const number = context.hintsUsed + 1;
    setMessages((current) => [
      ...current,
      { role: "user", text: hintText },
      { role: "model", text: `Dica ${number}: ${nextHint}` },
    ]);
    onHint();
  }

  const highlightedStageTitle = conceptStepLabel(context.conceptId);

  return (
    <div className="flex min-h-[calc(100vh-112px)] w-full flex-col">
      <section className="rm-panel flex min-h-0 flex-1 flex-col gap-4 p-4 sm:p-6" aria-labelledby="tutor-chat-title">
        <header className="flex flex-col gap-1.5 border-b border-line pb-4">
          <span className="rm-eyebrow text-accent!">Aprendizagem guiada · Conceito atual</span>
          <h1 id="tutor-chat-title" className="m-0 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {highlightedStageTitle}
          </h1>
          <p className="m-0 text-sm text-ink-muted">
            Converse com seu tutor de Git, aprenda com o material da aula e pratique quando estiver pronto. Não envie dados pessoais.
          </p>
        </header>

        <div
          className="flex min-h-[220px] flex-1 flex-col gap-3 overflow-y-auto py-1"
          aria-live="polite"
          aria-label="Conversa com o tutor"
        >
          {(quizAnchor === null ? messages : messages.slice(0, quizAnchor)).map((message, index) => (
            <MessageBubble
              key={`${index}-${message.role}`}
              message={message}
              showStartQuizButton={Boolean(message.local && !practiceStarted)}
              onStartQuiz={onStartQuiz}
            />
          ))}

          {!practiceStarted && messages.some((message) => message.role === "model") && (
            <div className="flex flex-col items-start gap-2 self-start">
              <p className="m-0 max-w-[78ch] rounded-xl bg-surface-sunk px-4 py-3 text-sm leading-6">
                Continue conversando ou reveja uma etapa anterior. Para iniciar o questionário sobre {context.concept}, clique em{" "}
                <strong>Fazer questionário</strong> ao final da aula guiada.
              </p>
            </div>
          )}

          {practiceStarted && (
            <article className="flex w-full flex-col gap-4 self-start rounded-xl border border-line bg-surface-sunk p-4 sm:p-5" aria-label="Atividade sugerida pelo tutor">
              <div className="flex flex-col gap-1">
                <span className="rm-eyebrow">Atividade do questionário</span>
                <p className="m-0 text-sm leading-6">{activityPrompt}</p>
              </div>
              {activityContent}
              {!hintsRemaining && <p className="m-0 text-xs text-ink-muted">As dicas desta atividade já foram usadas.</p>}
            </article>
          )}

          {quizAnchor !== null &&
            messages.slice(quizAnchor).map((message, index) => <MessageBubble key={`after-${index}-${message.role}`} message={message} />)}

          {loading && <p className="m-0 self-start text-sm text-ink-muted" role="status">O tutor está pensando…</p>}
          {error && (
            <div className="flex flex-wrap items-center gap-2 self-start rounded-xl bg-warning-tint px-4 py-3 text-sm" role="alert">
              <span>{error}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {practiceStarted && hintsRemaining > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
            <button type="button" className="rm-btn" onClick={requestHint} disabled={loading}>
              {context.hintsUsed === 0 ? "Preciso de uma dica" : "Preciso de outra dica"}
            </button>
            <span className="text-xs text-ink-muted">
              {hintsRemaining} {hintsRemaining === 1 ? "dica disponível" : "dicas disponíveis"} · acerto agora vale +{hintWorth}
            </span>
          </div>
        )}

        <form className="flex flex-col gap-3 border-t border-line pt-4" onSubmit={sendMessage}>
          {!practiceStarted && topics.length > 0 && <div className="flex flex-wrap items-center gap-2" aria-label="Etapas anteriores para revisão">
            <span className="text-xs text-ink-muted">Rever etapa anterior:</span>
            {topics.map((topic) => (
              <button
                key={topic.id}
                type="button"
                className="rm-btn rm-btn--ghost text-xs"
                disabled={loading || topic.id === lessonConceptId}
                onClick={() => void reviewTopic(topic)}
              >
                {topic.label}
              </button>
            ))}
          </div>}
          <label className="sr-only" htmlFor="tutor-chat-message">Sua mensagem para o tutor</label>
          <textarea
            id="tutor-chat-message"
            className="min-h-20 resize-y rounded-xl border border-line bg-surface px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            value={input}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(event) => setInput(event.target.value)}
            placeholder={`Pergunte sobre ${lessonContext.concept} ou sobre a atividade atual…`}
            disabled={loading}
            aria-describedby="tutor-chat-limit"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span id="tutor-chat-limit" className="text-xs text-ink-muted">
              {remaining} caracteres restantes
            </span>
            <button type="submit" className="rm-btn rm-btn--primary" disabled={loading || !input.trim()}>
              {loading ? "Enviando…" : "Enviar"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}