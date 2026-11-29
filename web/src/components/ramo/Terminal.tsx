"use client";

import { useEffect, useRef, useState } from "react";
import type { LineKind } from "@/simulator/commands";

export interface TerminalLine {
  id: number;
  kind: LineKind | "input" | "info";
  text: string;
}

interface Props {
  title: string;
  lines: TerminalLine[];
  history: string[];
  enabled: boolean;
  disabledMessage: string;
  onRun: (input: string) => void;
}

/** Linha do simulador → tipo de linha do Ramo. */
const LINE_CLASS: Record<TerminalLine["kind"], string> = {
  input: "rm-term-line--cmd",
  stdout: "rm-term-line--out",
  stderr: "rm-term-line--error",
  explain: "rm-term-line--hint",
  info: "rm-term-line--muted",
};

/** Terminal simulado (Ramo: Terminal). Escuro nos dois temas; ↑ e ↓ navegam no histórico. */
export function Terminal({ title, lines, history, enabled, disabledMessage, onRun }: Props) {
  const [value, setValue] = useState("");
  const [cursor, setCursor] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [lines]);

  const navigate = (direction: -1 | 1) => {
    if (history.length === 0) return;
    const next = cursor === null ? (direction === -1 ? history.length - 1 : null) : cursor + direction;
    if (next === null || next >= history.length) {
      setCursor(null);
      setValue("");
    } else {
      const clamped = Math.max(0, next);
      setCursor(clamped);
      setValue(history[clamped]);
    }
  };

  return (
    <section className="rm-term" aria-label="Terminal simulado" onClick={() => inputRef.current?.focus()}>
      <div className="rm-term-bar">
        <span aria-hidden />
        <span aria-hidden />
        <span aria-hidden />
        <em>{title}</em>
      </div>
      <div className="rm-term-body" ref={bodyRef} role="log" aria-live="polite">
        {lines.map((line) => (
          <div key={line.id} className={`rm-term-line ${LINE_CLASS[line.kind]}`}>
            {line.kind === "info" ? `# ${line.text}` : line.text || " "}
          </div>
        ))}
        {!enabled && <div className="rm-term-line rm-term-line--muted"># {disabledMessage}</div>}
      </div>
      {enabled && (
        <form
          className="rm-term-input"
          onSubmit={(e) => {
            e.preventDefault();
            onRun(value);
            setValue("");
            setCursor(null);
          }}
        >
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                navigate(-1);
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                navigate(1);
              }
            }}
            placeholder="digite um comando e pressione Enter"
            maxLength={200}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Digite um comando"
          />
        </form>
      )}
    </section>
  );
}
