"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { Effect } from "@/simulator/commands";
import { headSnapshot, type RemoteRepo, type RepoState } from "@/simulator/repo";
import { PacketLayer } from "../stage/packets";
import { type Area, AREA_LABEL, stagedPaths, stageStats, type StagePlan, TERMINAL } from "../stage/stageModel";

export { stagedPaths };

interface Props {
  repo: RepoState;
  effects?: Effect[];
  /** Muda a cada comando; dispara as animações de lugar (FLIP). */
  effectSeq?: number;
  /** Plano do palco animado (spec 06): bolinhas, etiquetas e falhas. */
  plan?: StagePlan | null;
  /** Muda a cada comando ou ao pedir "Ver de novo"; dispara o plano. */
  playKey?: string | number;
  /** Área em destaque para o conceito atual. */
  focus?: Area | null;
  /** Mostra o cabeçalho do palco (terminal e chips de estado). */
  header?: boolean;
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

/** Repositório hospedado que a coluna remota mostra: o origin ou, antes de conectar, o único que existe. */
export function remoteToShow(repo: RepoState): RemoteRepo | null {
  if (repo.origin) return repo.hosted[repo.origin] ?? { url: repo.origin, commits: [], branches: {} };
  return Object.values(repo.hosted)[0] ?? null;
}

/** Chips de estado do palco: arquivos, preparados, commits e árvore limpa. */
function StageChips({ repo }: { repo: RepoState }) {
  const s = stageStats(repo);
  const chip = "stage-chip";
  return (
    <ul className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0" aria-label="Estado do repositório">
      <li className={chip}>
        <span>Arquivos</span>
        <b>{s.files}</b>
      </li>
      {s.initialized ? (
        <>
          <li className={chip}>
            <span>Preparados</span>
            <b>{s.staged}</b>
          </li>
          <li className={chip}>
            <span>Commits</span>
            <b>{s.commits}</b>
          </li>
          <li className={`${chip} ${s.clean ? "stage-chip--ok" : "stage-chip--warn"}`}>
            <span>Árvore limpa?</span>
            <b>{s.clean ? "sim" : "não"}</b>
          </li>
        </>
      ) : (
        <li className={`${chip} stage-chip--warn`}>
          <span>Repositório?</span>
          <b>não</b>
        </li>
      )}
      {s.initialized && (repo.origin || Object.keys(repo.hosted).length > 0) && (
        <li className={`${chip} ${repo.origin ? "stage-chip--ok" : "stage-chip--warn"}`}>
          <span>Remoto</span>
          <b>{repo.origin ? "origin" : "não"}</b>
        </li>
      )}
    </ul>
  );
}

/** As áreas do Git como palco animado (Ramo: GitAreas + spec 06). */
export function GitAreas({
  repo,
  effects = [],
  effectSeq = 0,
  plan = null,
  playKey,
  focus = null,
  header = false,
  compact = false,
  label = "Áreas do Git",
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const layer = useRef<PacketLayer | null>(null);
  const rects = useRef(new Map<string, DOMRect>());

  // Palco animado: bolinhas, etiquetas e falhas do último comando. Roda antes do FLIP
  // (efeitos rodam na ordem em que são declarados), para medir as posições finais.
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (!hostRef.current || !svgRef.current || !tagsRef.current) return;
    layer.current ??= new PacketLayer(hostRef.current, svgRef.current, tagsRef.current);
    // Ao montar (voltar da apresentação ou da revisão) não repete o último comando:
    // só anima quando playKey muda depois disso (comando novo ou "Ver de novo").
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (plan) layer.current.play(plan, prefersReducedMotion());
    else layer.current.stop(); // palco limpo (reinício ou atividade nova): cancela a animação antiga
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey]);
  // FLIP: chips e commits saem do lugar antigo e voam até o novo.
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
        }
      }
    }
    const next = new Map<string, DOMRect>();
    grid.querySelectorAll("[data-k]").forEach((el) => next.set(el.getAttribute("data-k")!, el.getBoundingClientRect()));
    rects.current = next;
    // As animações dependem só de um novo comando (effectSeq), não de cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectSeq, repo]);

  useEffect(() => () => layer.current?.destroy(), []);

  const work = Object.keys(repo.workingDir).sort();
  const staged = stagedPaths(repo);
  const commits = [...repo.commits].reverse();
  const remote = remoteToShow(repo);
  const remoteCommits = remote ? [...remote.commits].reverse() : [];
  const emptyText = "só existe depois do git init";
  const areaClass = (area: Area) => (focus && focus !== area ? "stage-dim" : focus === area ? "stage-focus" : "");
  const minH = compact ? { minHeight: 132 } : undefined;

  return (
    <div ref={hostRef} className="relative flex flex-col gap-2.5">
      {header && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span data-k={TERMINAL} className="stage-term" aria-hidden>
            $ terminal
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {focus && (
              <span className="stage-chip stage-chip--focus">
                <span>Em foco</span>
                <b>{AREA_LABEL[focus]}</b>
              </span>
            )}
            <StageChips repo={repo} />
          </div>
        </div>
      )}

      <div ref={gridRef} className="rm-areas" style={{ gridTemplateColumns: `repeat(${remote ? 4 : 3}, minmax(0, 1fr))` }} role="group" aria-label={label}>
        <section className={`rm-area rm-area--work ${areaClass("work")}`} style={minH} data-k="col:work" aria-label="Diretório de trabalho">
          <header>
            <span className="rm-label">Diretório de trabalho</span>
          </header>
          {work.length === 0 && <p className="rm-area-empty">pasta vazia</p>}
          {work.map((p) => {
            const letter = workLetter(repo, p);
            const untracked = repo.initialized && !(p in repo.index);
            return (
              <div
                key={p}
                data-k={`work:${p}`}
                className={`rm-chip ${letter === "✓" ? "rm-chip--clean" : `rm-chip--${letter}`} ${untracked ? "rm-chip--untracked" : ""}`}
                title={untracked ? "não rastreado (nunca foi adicionado)" : letter === "U" ? "novo (não está no último commit)" : letter === "M" ? "modificado desde o último commit" : "igual ao último commit"}
              >
                <i aria-hidden>{letter}</i>
                <span className="sr-only">{untracked ? "não rastreado:" : letter === "U" ? "novo:" : letter === "M" ? "modificado:" : "limpo:"}</span>
                {p}
              </div>
            );
          })}
        </section>

        <section className={`rm-area rm-area--stage ${areaClass("stage")}`} style={minH} data-k="col:stage" aria-label="Staging area">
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

        <section className={`rm-area rm-area--repo ${areaClass("repo")}`} style={minH} data-k="col:repo" aria-label="Repositório local">
          <header>
            <span className="rm-label">Repositório local</span>
          </header>
          {!repo.initialized && <p className="rm-area-empty">{emptyText}</p>}
          {repo.initialized && commits.length === 0 && <p className="rm-area-empty">nenhum commit ainda</p>}
          {commits.map((c) => {
            const files = Object.keys(c.snapshot).length;
            const refs = [
              ...Object.entries(repo.branches).filter(([, id]) => id === c.id).map(([name]) => name),
              ...Object.entries(repo.tracking).filter(([, id]) => id === c.id).map(([name]) => `origin/${name}`),
            ];
            return (
              <div key={c.id} data-k={`repo:${c.id}`} className="rm-commit">
                <b>
                  {c.id}
                  {refs.map((name) => (
                    <span key={name} className="ml-auto text-[9px] font-bold">
                      {name === repo.head ? `◂ HEAD · ${name}` : name}
                    </span>
                  ))}
                </b>
                <span>{c.message}</span>
                <small>
                  {c.mergeParentId ? "merge · " : ""}
                  {files} {files === 1 ? "arquivo" : "arquivos"}
                </small>
              </div>
            );
          })}
        </section>

        {remote && (
          <section className={`rm-area rm-area--remote ${areaClass("remote")}`} style={minH} data-k="col:remote" aria-label="Repositório remoto">
            <header>
              <span className="rm-label">Repositório remoto</span>
              <small title={remote.url}>{repo.origin ? "origin" : "na internet"}</small>
            </header>
            {remoteCommits.length === 0 && <p className="rm-area-empty">repositório vazio no servidor</p>}
            {remoteCommits.map((c) => {
              const files = Object.keys(c.snapshot).length;
              const refs = Object.entries(remote.branches).filter(([, id]) => id === c.id).map(([name]) => name);
              return (
                <div key={c.id} data-k={`remote:${c.id}`} className="rm-commit">
                  <b>
                    {c.id}
                    {refs.map((name) => (
                      <span key={name} className="ml-auto text-[9px] font-bold">
                        {name}
                      </span>
                    ))}
                  </b>
                  <span>{c.message}</span>
                  <small>
                    {c.mergeParentId ? "merge · " : ""}
                    {files} {files === 1 ? "arquivo" : "arquivos"}
                  </small>
                </div>
              );
            })}
          </section>
        )}
      </div>

      {/* Camadas do palco animado: linhas e bolinhas (SVG) e etiquetas (HTML). */}
      <svg ref={svgRef} className="stage-layer" aria-hidden />
      <div ref={tagsRef} className="stage-tags" aria-hidden />
    </div>
  );
}
