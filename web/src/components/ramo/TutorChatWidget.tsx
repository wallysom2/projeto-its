"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { ConceptId } from "@/domain/concepts";
import { FormattedText } from "./FormattedText";

const MAX_MESSAGE_LENGTH = 1200;
/** Só mostra o contador de caracteres quando o limite está perto. */
const SHOW_COUNTER_BELOW = 200;

export interface TutorRequestContext {
  conceptId: ConceptId;
  lessonConceptId: ConceptId;
  activityId: string;
  attempts: number;
  hintsUsed: number;
  outcome: "correct" | "partial" | "error" | null;
  work: string;
  practiceStarted: boolean;
}

interface Message {
  role: "user" | "model";
  text: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Nome do assunto em estudo (etapa atual ou revisão), mostrado no cabeçalho. */
  topicLabel: string;
  context: TutorRequestContext;
  /** Mensagem de boas-vindas no chat vazio; não é enviada ao modelo. */
  greeting?: string;
}

function isReplyResult(value: unknown): value is { reply: string } {
  return typeof value === "object" && value !== null && "reply" in value && typeof value.reply === "string";
}

async function requestTutor(message: string, history: Message[], context: TutorRequestContext): Promise<string> {
  const response = await fetch("/api/tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, mode: "chat", history: history.slice(-8), context }),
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

function ChatIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

/** Avatar do tutor: um ramo do Git (dois commits ligados). */
function TutorAvatar({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent ${small ? "mt-0.5 h-7 w-7" : "h-10 w-10"}`}
      aria-hidden
    >
      <svg width={small ? 14 : 18} height={small ? 14 : 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="6" cy="6" r="2.5" />
        <circle cx="6" cy="18" r="2.5" />
        <circle cx="18" cy="9" r="2.5" />
        <path d="M6 8.5v7M18 11.5c0 3-4 3.5-9.5 5" />
      </svg>
    </span>
  );
}

/**
 * Chat com o agente tutor num botão flutuante (spec 07). Fica disponível em toda a prática
 * sem ocupar a área da aula e do questionário. A conversa vive só na memória deste
 * componente; o pai troca a `key` quando o assunto muda, o que recomeça a conversa.
 */
export function TutorChatWidget({ open, onOpenChange, topicLabel, context, greeting }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const remaining = MAX_MESSAGE_LENGTH - input.length;

  useEffect(() => {
    if (open) textareaRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading, open]);

  // Cresce com o texto até 120px, como num app de mensagens.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  }, [input]);

  function close() {
    onOpenChange(false);
    launcherRef.current?.focus();
  }

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (!text || text.length > MAX_MESSAGE_LENGTH || loading) return;

    const previous = messages;
    setMessages([...previous, { role: "user", text }]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const reply = await requestTutor(text, previous, context);
      setMessages((current) => [...current, { role: "model", text: reply }]);
    } catch (reason) {
      setMessages(previous);
      setInput(text);
      const message = reason instanceof Error ? reason.message : "Falha inesperada ao conversar com o tutor.";
      setError(
        message.toLowerCase().includes("cota")
          ? "O tutor de conversa está sem cota no momento. A aula e o questionário continuam disponíveis; tente perguntar novamente mais tarde."
          : message,
      );
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => onOpenChange(true)}
        aria-label="Abrir chat com o tutor"
        aria-expanded={open}
        aria-controls="tutor-chat-window"
        className={`fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-lg shadow-accent/30 transition-all duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none ${
          open ? "pointer-events-none scale-0 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        <ChatIcon />
      </button>

      <section
        id="tutor-chat-window"
        role="dialog"
        aria-modal="false"
        aria-labelledby="tutor-chat-title"
        inert={!open}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
        className={`fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6 flex h-[600px] max-h-[calc(100vh-7.5rem)] w-[380px] max-w-[calc(100vw-2rem)] origin-bottom-right flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl transition-all duration-300 motion-reduce:transition-none ${
          open ? "pointer-events-auto translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-4 scale-95 opacity-0"
        }`}
      >
        <header className="flex items-center gap-3 border-b border-line bg-surface-sunk/60 px-3 py-3">
          <span className="relative">
            <TutorAvatar />
            <span
              className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-success ${loading ? "animate-pulse" : ""}`}
              aria-hidden
            />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 id="tutor-chat-title" className="m-0 text-sm font-semibold">Tutor de Git</h2>
            <span className="truncate text-xs text-ink-muted">Conversando sobre {topicLabel}</span>
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded-md p-2 text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="Fechar chat"
            title="Fechar chat"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </header>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4" aria-live="polite" aria-label="Conversa com o tutor">
          {messages.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-tint text-accent">
                <ChatIcon size={28} />
              </span>
              <p className="m-0 text-sm leading-6 text-ink-muted">
                {greeting ?? (
                  <>
                    Ficou com alguma dúvida sobre <strong className="text-ink">{topicLabel}</strong>? Pergunte aqui. Eu explico com o
                    material da aula, sem entregar a resposta do questionário.
                  </>
                )}
              </p>
              <p className="m-0 text-xs text-ink-faint">Não envie dados pessoais.</p>
            </div>
          )}

          {messages.map((message, index) => (
            <div key={index} className={`rm-chat-in flex gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              {message.role === "model" && <TutorAvatar small />}
              <p
                className={`m-0 max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${
                  message.role === "user"
                    ? "rounded-tr-sm bg-accent text-accent-ink"
                    : "rounded-tl-sm border border-line bg-surface-sunk text-ink"
                }`}
              >
                <FormattedText text={message.text} />
              </p>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start gap-2" role="status" aria-label="O tutor está pensando">
              <TutorAvatar small />
              <span className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-line bg-surface-sunk px-4 py-3.5">
                {[0, 0.2, 0.4].map((delay) => (
                  <span
                    key={delay}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted motion-reduce:animate-none"
                    style={{ animationDelay: `${delay}s` }}
                  />
                ))}
              </span>
            </div>
          )}

          {error && (
            <p className="m-0 rounded-xl bg-warning-tint px-3.5 py-2.5 text-sm leading-6" role="alert">
              {error}
            </p>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={send} className="border-t border-line bg-surface-sunk/60 p-3">
          <div className="flex items-end gap-2 rounded-xl border border-line bg-surface p-1.5 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
            <label className="sr-only" htmlFor="tutor-chat-message">Sua mensagem para o tutor</label>
            <textarea
              id="tutor-chat-message"
              ref={textareaRef}
              rows={1}
              value={input}
              maxLength={MAX_MESSAGE_LENGTH}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Pergunte sobre ${topicLabel}…`}
              disabled={loading}
              aria-describedby="tutor-chat-help"
              className="max-h-[120px] min-h-9 w-full resize-none bg-transparent px-2 py-2 text-sm text-ink outline-none placeholder:text-ink-faint"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Enviar mensagem"
              className="mb-0.5 shrink-0 rounded-lg bg-accent p-2 text-accent-ink transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:bg-surface-sunk disabled:text-ink-faint disabled:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
          <p id="tutor-chat-help" className="m-0 mt-1.5 px-1 text-[11px] text-ink-faint">
            {remaining < SHOW_COUNTER_BELOW ? `${remaining} caracteres restantes` : "Enter envia · Shift+Enter quebra a linha"}
          </p>
        </form>
      </section>
    </>
  );
}
