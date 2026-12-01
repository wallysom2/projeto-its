"use client";

import { useState } from "react";
import { CONCEPTS, displayLabel } from "@/domain/concepts";
import type { Action, AppState } from "../appState";

const MVP = CONCEPTS.filter((c) => c.inMvp);

/**
 * Painel só para desenvolvimento: pular direto para qualquer conceito do MVP (dominando os
 * pré-requisitos automaticamente) e resolver a atividade atual sem responder, para testar o
 * conteúdo de etapas mais avançadas sem repetir o questionário inteiro do início.
 */
export function DevPanel({ state, dispatch }: { state: AppState; dispatch: (a: Action) => void }) {
  const [open, setOpen] = useState(false);
  const canAutoSolve = state.screen === "pratica" && state.session.current && !state.session.current.solved;

  return (
    <div className="fixed bottom-3 right-3 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="flex max-h-[70vh] w-72 flex-col gap-3 overflow-y-auto rounded-xl border border-line bg-surface p-3 text-sm shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <strong className="text-xs uppercase tracking-wide text-ink-muted">Ferramentas de dev</strong>
            <button type="button" className="rm-btn rm-btn--ghost text-xs" onClick={() => dispatch({ type: "restart", now: Date.now() })}>
              Reiniciar
            </button>
            <button type="button" className="rm-btn rm-btn--ghost text-xs" onClick={() => dispatch({ type: "newSession", now: Date.now() })}>
              Nova sessão
            </button>
          </div>
          {canAutoSolve && (
            <button
              type="button"
              className="rm-btn rm-btn--primary text-xs"
              onClick={() => dispatch({ type: "devAutoSolve", now: Date.now() })}
            >
              Resolver atividade atual
            </button>
          )}
          <div className="flex flex-col gap-1">
            <span className="text-xs text-ink-muted">Pular para (domina os pré-requisitos):</span>
            {MVP.map((concept) => (
              <button
                key={concept.id}
                type="button"
                className="rm-btn rm-btn--ghost justify-start text-xs"
                onClick={() => dispatch({ type: "devJumpTo", conceptId: concept.id, now: Date.now() })}
              >
                {displayLabel(concept)}
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        className="rm-btn rm-btn--primary text-xs shadow-lg"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? "Fechar dev" : "Dev"}
      </button>
    </div>
  );
}
