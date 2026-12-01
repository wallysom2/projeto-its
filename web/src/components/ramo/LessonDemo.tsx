"use client";

import { useEffect, useState } from "react";
import { getPresentation } from "@/content/presentations";
import type { ConceptId } from "@/domain/concepts";
import { run } from "@/simulator/commands";
import { BranchGraph, graphIsInteresting } from "../stage/BranchGraph";
import { planFor } from "../stage/stageModel";
import { WorktreePanel } from "../stage/WorktreePanel";
import { GitAreas } from "./GitAreas";

/** Conceitos em que o grafo de branches ajuda a ver o efeito do comando. */
const GRAPH_CONCEPTS = new Set<ConceptId>(["branch", "git-merge", "gitflow", "sincronizacao-remoto", "git-worktree"]);

/** Destaca as partes da sintaxe que o estudante troca (<arquivo>, <mensagem>). */
export function Syntax({ text, size = "lg" }: { text: string; size?: "lg" | "md" }) {
  const parts = text.split(/(<[^>]+>)/);
  return (
    <div className={`font-mono font-semibold break-words ${size === "lg" ? "text-[22px] leading-[1.3]" : "text-[17px] leading-[1.4]"}`}>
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
export function LessonDemo({ conceptId }: { conceptId: ConceptId }) {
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
