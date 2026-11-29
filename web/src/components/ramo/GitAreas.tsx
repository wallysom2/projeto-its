"use client";

import { useLayoutEffect, useRef } from "react";
import type { Effect } from "@/simulator/commands";
import { headSnapshot, type RepoState } from "@/simulator/repo";

interface Props {
  repo: RepoState;
  effects?: Effect[];
  /** Muda a cada comando; dispara as animações. */
  effectSeq?: number;
  compact?: boolean;
  label?: string;
}

type FileLetter = "U" | "M" | "✓";

/** Status de cada arquivo em relação ao último commit (Ramo: FileChip U / M / ✓). */
export function workLetter(repo: RepoState, path: string): FileLetter {
  if (!repo.initialized) return "U";
  const head = headSnapshot(repo);
  if (!(path in head)) return "U";
  return head[path] === repo.workingDir[path] ? "✓" : "M";
}

/** Arquivos da staging area que entram no próximo commit (diferentes do último commit). */
export function stagedPaths(repo: RepoState): string[] {
  const head = headSnapshot(repo);
  return Object.keys(repo.index)
    .filter((p) => head[p] !== repo.index[p])
    .sort();
}

const FLY_MS = 520;
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Faz o elemento "voar" do retângulo antigo até a posição atual (FLIP). */
function flyFrom(node: Element, from: DOMRect) {
  const to = node.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
  node.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)`, boxShadow: "var(--shadow-raised)" },
      { transform: "none", boxShadow: "none" },
    ],
    { duration: FLY_MS, easing: "cubic-bezier(.2,.8,.2,1)" },
  );
}

function pulse(node: Element) {
  node.animate([{ transform: "scale(0.96)", opacity: 0.4 }, { transform: "none", opacity: 1 }], {
    duration: 420,
    easing: "cubic-bezier(.2,.8,.2,1)",
  });
}

/** As áreas do Git lado a lado (Ramo: GitAreas). No MVP: trabalho, staging e repositório local. */
export function GitAreas({ repo, effects = [], effectSeq = 0, compact = false, label = "Áreas do Git" }: Props) {
  const gridRef = useRef<HTMLDivElement>(null);
  const rects = useRef(new Map<string, DOMRect>());

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const previous = rects.current;
    const find = (k: string) => grid.querySelector(`[data-k="${CSS.escape(k)}"]`);

    if (!prefersReducedMotion()) {
      for (const effect of effects) {
        if (effect.type === "add") {
          for (const path of effect.paths) {
            const node = find(`stage:${path}`);
            const from = previous.get(`work:${path}`);
            if (node && from) flyFrom(node, from);
          }
        } else if (effect.type === "commit") {
          const node = find(`repo:${effect.id}`);
          const from = [...previous.entries()].find(([k]) => k.startsWith("stage:"))?.[1] ?? previous.get("col:stage");
          if (node && from) flyFrom(node, from);
        } else if (effect.type === "file") {
          const node = find(`work:${effect.path}`);
          if (node) pulse(node);
        } else if (effect.type === "init") {
          for (const k of ["col:stage", "col:repo"]) {
            const node = find(k);
            if (node) pulse(node);
          }
        }
      }
    }

    const next = new Map<string, DOMRect>();
    grid.querySelectorAll("[data-k]").forEach((el) => next.set(el.getAttribute("data-k")!, el.getBoundingClientRect()));
    rects.current = next;
    // As animações dependem só de um novo comando (effectSeq), não de cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectSeq, repo]);

  const work = Object.keys(repo.workingDir).sort();
  const staged = stagedPaths(repo);
  const commits = [...repo.commits].reverse();
  const emptyText = "só existe depois do git init";

  return (
    <div
      ref={gridRef}
      className="rm-areas"
      style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
      role="group"
      aria-label={label}
    >
      <section className="rm-area rm-area--work" style={compact ? { minHeight: 132 } : undefined} data-k="col:work" aria-label="Diretório de trabalho">
        <header>
          <span className="rm-label">Diretório de trabalho</span>
        </header>
        {work.length === 0 && <p className="rm-area-empty">pasta vazia</p>}
        {work.map((p) => {
          const letter = workLetter(repo, p);
          return (
            <div
              key={p}
              data-k={`work:${p}`}
              className={`rm-chip ${letter === "✓" ? "rm-chip--clean" : `rm-chip--${letter}`}`}
              title={letter === "U" ? "novo (não está no último commit)" : letter === "M" ? "modificado desde o último commit" : "igual ao último commit"}
            >
              <i aria-hidden>{letter}</i>
              <span className="sr-only">{letter === "U" ? "novo:" : letter === "M" ? "modificado:" : "limpo:"}</span>
              {p}
            </div>
          );
        })}
      </section>

      <section className="rm-area rm-area--stage" style={compact ? { minHeight: 132 } : undefined} data-k="col:stage" aria-label="Staging area">
        <header>
          <span className="rm-label">Staging area</span>
        </header>
        {!repo.initialized && <p className="rm-area-empty">{emptyText}</p>}
        {repo.initialized && staged.length === 0 && <p className="rm-area-empty">nada preparado</p>}
        {staged.map((p) => (
          <div key={p} data-k={`stage:${p}`} className="rm-chip rm-chip--A" title="preparado para o próximo commit">
            <i aria-hidden>A</i>
            <span className="sr-only">preparado:</span>
            {p}
          </div>
        ))}
      </section>

      <section className="rm-area rm-area--repo" style={compact ? { minHeight: 132 } : undefined} data-k="col:repo" aria-label="Repositório local">
        <header>
          <span className="rm-label">Repositório local</span>
        </header>
        {!repo.initialized && <p className="rm-area-empty">{emptyText}</p>}
        {repo.initialized && commits.length === 0 && <p className="rm-area-empty">nenhum commit ainda</p>}
        {commits.map((c, i) => {
          const files = Object.keys(c.snapshot).length;
          return (
            <div key={c.id} data-k={`repo:${c.id}`} className="rm-commit">
              <b>
                {c.id}
                {i === 0 && <span className="ml-auto text-[9px] font-bold">◂ HEAD</span>}
              </b>
              <span>{c.message}</span>
              <small>
                {files} {files === 1 ? "arquivo" : "arquivos"}
              </small>
            </div>
          );
        })}
      </section>
    </div>
  );
}
