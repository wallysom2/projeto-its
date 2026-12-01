"use client";

import { useEffect, useState } from "react";
import { getPresentation } from "@/content/presentations";
import { type ConceptId, displayLabel, effectivePrerequisites, getConcept } from "@/domain/concepts";
import { run } from "@/simulator/commands";
import type { Action } from "../appState";
import { GitAreas } from "../ramo/GitAreas";
import { BranchGraph, graphIsInteresting } from "../stage/BranchGraph";
import { planFor } from "../stage/stageModel";
import { WorktreePanel } from "../stage/WorktreePanel";

/** Conceitos em que o grafo de branches ajuda a ver o efeito do comando. */
const GRAPH_CONCEPTS = new Set<ConceptId>(["branch", "git-merge", "gitflow", "sincronizacao-remoto", "git-worktree"]);

/** Destaca as partes da sintaxe que o estudante troca (<arquivo>, <mensagem>). */
function Syntax({ text }: { text: string }) {
  const parts = text.split(/(<[^>]+>)/);
  return (
    <div className="font-mono text-[22px] leading-[1.3] font-semibold break-words">
      {parts.map((part, i) =>
        part.startsWith("<") ? (
          <var key={i} className="text-accent not-italic">
            {part}
          </var>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </div>
  );
}

/** Antes e depois do comando da demonstração, com a animação das áreas. */
function Demo({ conceptId }: { conceptId: ConceptId }) {
  const { demo } = getPresentation(conceptId);
  // Cada "rodada" mostra o antes e, logo depois, anima até o depois.
  const [phase, setPhase] = useState({ replay: 0, showAfter: false });
  const { replay, showAfter } = phase;

  useEffect(() => {
    if (showAfter) return;
    const t = setTimeout(() => setPhase((p) => ({ ...p, showAfter: true })), 450);
    return () => clearTimeout(t);
  }, [replay, showAfter]);
  const setReplay = () => setPhase((p) => ({ replay: p.replay + 1, showAfter: false }));

  if (!demo) return null;
  const result = run(demo.before, demo.command);
  const changed = result.state !== demo.before;

  if (!changed) {
    return (
      <div className="flex flex-col gap-2">
        <span className="rm-eyebrow">O que o comando mostra</span>
        <div className="rm-term">
          <div className="rm-term-body">
            <div className="rm-term-line rm-term-line--cmd">{demo.command}</div>
            {result.lines.map((l, i) => (
              <div key={i} className="rm-term-line rm-term-line--out">
                {l.text || " "}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="rm-eyebrow">Antes</span>
        <GitAreas repo={demo.before} compact label="Antes do comando" />
      </div>
      <div className="flex flex-col gap-2">
        <span className="rm-eyebrow text-accent!">
          Depois de <code className="font-mono normal-case tracking-normal">{demo.command}</code>
        </span>
        <GitAreas
          repo={showAfter ? result.state : demo.before}
          effects={showAfter ? result.effects : []}
          effectSeq={showAfter ? replay * 2 + 1 : replay * 2}
          plan={showAfter ? planFor(demo.command, result, demo.before) : null}
          playKey={showAfter ? replay * 2 + 1 : replay * 2}
          compact
          label="Depois do comando"
        />
      </div>
      <WorktreePanel repo={showAfter ? result.state : demo.before} />
      {(GRAPH_CONCEPTS.has(conceptId) || graphIsInteresting(result.state)) && <BranchGraph repo={showAfter ? result.state : demo.before} />}
      <button type="button" className="rm-btn rm-btn--ghost self-start" onClick={setReplay}>
        Ver a animação de novo
      </button>
    </div>
  );
}

/** Tela 2 — Apresentação do conceito (docs/telas/conceito.html). */
export function Conceito({ conceptId, isTerminal, dispatch }: { conceptId: ConceptId; isTerminal: boolean; dispatch: (a: Action) => void }) {
  const p = getPresentation(conceptId);
  const prereqs = effectivePrerequisites(conceptId).map((c) => displayLabel(c));

  return (
    <main className="mx-auto box-border flex w-full max-w-[1200px] flex-col gap-7 px-6 py-10 sm:px-10">
      <div className="flex flex-col gap-2">
        <span className="rm-eyebrow">
          {displayLabel(getConcept(conceptId))} · {prereqs.length ? `requer ${prereqs.join(" e ")}` : "primeiro conceito do caminho"}
        </span>
        <h1 className="m-0 max-w-[18ch] font-display text-[44px] leading-[48px] font-bold tracking-[-0.03em] sm:text-[52px] sm:leading-[56px]">
          {p.headline}
        </h1>
      </div>

      <section className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex min-w-0 flex-col gap-4 p-8">
          {p.syntax && <Syntax text={p.syntax} />}
          <p className="m-0 max-w-[46ch] text-base leading-[26px]">{p.summary}</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1 rounded-[10px] bg-success-tint px-4 py-3.5">
              <span className="rm-eyebrow text-success!">Muda</span>
              <span className="text-sm leading-[21px]">{p.changes}</span>
            </div>
            <div className="flex flex-col gap-1 rounded-[10px] bg-surface-sunk px-4 py-3.5">
              <span className="rm-eyebrow">Não muda</span>
              <span className="text-sm leading-[21px]">{p.unchanged}</span>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5 border-l border-line bg-surface-sunk px-8 py-7">
          {p.demo ? (
            <Demo conceptId={conceptId} />
          ) : p.example?.kind === "code" ? (
            <div className="flex flex-col gap-2">
              <span className="rm-eyebrow">Exemplo</span>
              <pre className="m-0 rounded-[10px] border border-line bg-surface p-4 font-mono text-[13px] leading-[22px]">{p.example.content}</pre>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <span className="rm-eyebrow">No dia a dia</span>
              <p className="m-0 text-[15px] leading-6">{p.example?.content}</p>
            </div>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button type="button" className="rm-btn rm-btn--primary rm-btn--lg" onClick={() => dispatch({ type: "practice" })} autoFocus>
          {isTerminal ? "Praticar no terminal" : "Praticar"}
        </button>
      </div>
    </main>
  );
}
