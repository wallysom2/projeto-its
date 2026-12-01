"use client";

import { useState } from "react";
import type { Effect } from "@/simulator/commands";
import type { RepoState } from "@/simulator/repo";
import type { Caption } from "../captions";
import { GitAreas } from "../ramo/GitAreas";
import { BranchGraph, graphIsInteresting } from "./BranchGraph";
import type { Area, Change, StagePlan } from "./stageModel";
import { WorktreePanel } from "./WorktreePanel";

interface Props {
  repo: RepoState;
  effects: Effect[];
  effectSeq: number;
  /** Muda só quando chega um plano novo do palco (não muda com Enter vazio). */
  stageSeq: number;
  caption: Caption | null;
  stage: { plan: StagePlan; changes: Change[] } | null;
  focus: Area | null;
  showBranchGraph?: boolean;
}

const SIGN = {
  "+": { glyph: "+", cls: "stage-diff-sign--add", sr: "entrou" },
  "-": { glyph: "−", cls: "stage-diff-sign--del", sr: "saiu" },
  "~": { glyph: "↝", cls: "stage-diff-sign--mod", sr: "mudou" },
} as const;

/** Palco do repositório na prática (spec 06): áreas animadas + "O que mudou". */
export function RepoStage({ repo, effects, effectSeq, stageSeq, caption, stage, focus, showBranchGraph = false }: Props) {
  const [replay, setReplay] = useState(0);
  const changes = stage?.changes ?? [];

  return (
    <section className="rm-panel overflow-hidden" aria-label="Palco do repositório">
      <div className="p-3">
        <GitAreas repo={repo} effects={effects} effectSeq={effectSeq} plan={stage?.plan} playKey={`${stageSeq}-${replay}`} focus={focus} header />
      </div>
      <WorktreePanel repo={repo} />
      {(showBranchGraph || graphIsInteresting(repo)) && <BranchGraph repo={repo} />}
      <div className={`flex flex-col gap-2.5 border-t border-line px-4 py-3.5 ${caption?.error ? "bg-danger-tint" : ""}`} aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <span className="rm-eyebrow">O que mudou</span>
          {stage && (stage.plan.flights.length > 0 || stage.plan.pulses.length > 0 || stage.plan.tags.length > 0) && (
            <button type="button" className="rm-btn rm-btn--ghost h-7! px-2! text-xs!" onClick={() => setReplay((r) => r + 1)}>
              Ver de novo
            </button>
          )}
        </div>
        {caption ? (
          <>
            <code className={`font-mono text-[13px] font-medium ${caption.error ? "text-danger" : "text-accent"}`}>$ {caption.command}</code>
            {changes.length > 0 ? (
              <ul className="stage-diff">
                {changes.map((c, i) => (
                  <li key={i}>
                    <span className={`stage-diff-sign ${SIGN[c.sign].cls}`} aria-hidden>
                      {SIGN[c.sign].glyph}
                    </span>
                    <span>
                      <span className="sr-only">{SIGN[c.sign].sr}: </span>
                      {c.text}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="m-0 text-sm leading-[22px] text-ink">{caption.text}</p>
          </>
        ) : (
          <p className="m-0 text-sm text-ink-muted">Digite um comando: o caminho que ele faz aparece no palco, e as mudanças, aqui.</p>
        )}
      </div>
    </section>
  );
}
