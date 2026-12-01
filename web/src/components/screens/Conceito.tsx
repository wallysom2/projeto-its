"use client";

import { getPresentation } from "@/content/presentations";
import { type ConceptId, displayLabel, effectivePrerequisites, getConcept } from "@/domain/concepts";
import type { Action } from "../appState";
import { LessonDemo, Syntax } from "../ramo/LessonDemo";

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
            <LessonDemo conceptId={conceptId} />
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
