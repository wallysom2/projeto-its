"use client";

import { useEffect, useRef, useState } from "react";
import type { LineKind } from "@/simulator/commands";

export interface TerminalLine {
  id: number;
  kind: LineKind | "input" | "info";
  text: string;
}

interface Props {
  lines: TerminalLine[];
  history: string[];
  enabled: boolean;
  disabledMessage: string;
  onRun: (input: string) => void;
}

const PROMPT = "~/projeto $";

const LINE_CLASS: Record<TerminalLine["kind"], string> = {
  input: "text-slate-100",
  stdout: "text-slate-300",
  stderr: "text-rose-400",
  explain: "text-amber-300",
  info: "text-sky-300",
};

export function Terminal({ lines, history, enabled, disabledMessage, onRun }: Props) {
  const [value, setValue] = useState("");
  const [cursor, setCursor] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);

  const submit = () => {
    onRun(value);
    setValue("");
    setCursor(null);
  };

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
    <section
      aria-label="Terminal simulado"
      className={`flex min-h-[240px] flex-col overflow-hidden rounded-lg border border-slate-700 bg-[#0b1220] font-mono text-[13px] ${enabled ? "" : "opacity-60"}`}
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex items-center gap-1.5 border-b border-slate-800 px-3 py-1.5 text-xs text-slate-500">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
        <span className="ml-2">terminal simulado — nada é executado no seu computador</span>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-2" role="log" aria-live="polite">
        {lines.map((line) => (
          <div key={line.id} className={`whitespace-pre-wrap break-words ${LINE_CLASS[line.kind]}`}>
            {line.kind === "input" ? (
              <>
                <span className="text-emerald-400">{PROMPT}</span> {line.text}
              </>
            ) : line.kind === "explain" ? (
              `💡 ${line.text}`
            ) : (
              line.text || " "
            )}
          </div>
        ))}
        {enabled ? (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label htmlFor="terminal-input" className="shrink-0 text-emerald-400">
              {PROMPT}
            </label>
            <input
              id="terminal-input"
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
              maxLength={200}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Digite um comando"
              className="flex-1 bg-transparent text-slate-100 caret-emerald-400 outline-none"
            />
          </form>
        ) : (
          <p className="text-slate-500">{disabledMessage}</p>
        )}
        <div ref={endRef} />
      </div>
    </section>
  );
}
