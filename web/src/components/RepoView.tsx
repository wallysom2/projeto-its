"use client";

import type { Effect } from "@/simulator/commands";
import { computeStatus, headSnapshot, type RepoState } from "@/simulator/repo";

interface Props {
  repo: RepoState;
  effects: Effect[];
  /** Muda a cada comando, para reiniciar as animações. */
  effectSeq: number;
  dimmed: boolean;
}

function Column({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-md border border-slate-700 bg-slate-900/50 p-2.5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-300">{title}</h3>
        <p className="text-[11px] text-slate-500">{subtitle}</p>
      </div>
      <ul className="flex flex-col gap-1.5">{children}</ul>
    </div>
  );
}

function FileChip({ path, badge, tone, animate }: { path: string; badge?: string; tone: string; animate: boolean }) {
  return (
    <li className={`flex items-center justify-between gap-2 rounded border px-2 py-1 font-mono text-xs ${tone} ${animate ? "repo-pop" : ""}`}>
      <span className="truncate">📄 {path}</span>
      {badge && <span className="shrink-0 text-[10px] uppercase opacity-80">{badge}</span>}
    </li>
  );
}

const Empty = ({ text }: { text: string }) => <li className="text-xs italic text-slate-500">{text}</li>;

export function RepoView({ repo, effects, effectSeq, dimmed }: Props) {
  const status = computeStatus(repo);
  const head = headSnapshot(repo);
  const addedPaths = new Set(effects.flatMap((e) => (e.type === "add" ? e.paths : [])));
  const touchedPaths = new Set(effects.flatMap((e) => (e.type === "file" ? [e.path] : [])));
  const newCommit = effects.find((e) => e.type === "commit");
  const justInitialized = effects.some((e) => e.type === "init");
  const modified = new Set(status.modified);
  const untracked = new Set(status.untracked);
  const stagedChange = new Map(status.staged.map((s) => [s.path, s.change]));
  const workFiles = Object.keys(repo.workingDir).sort();
  const indexFiles = Object.keys(repo.index).sort();
  const commits = [...repo.commits].reverse();

  return (
    <section
      aria-label="Estado do repositório"
      className={`flex flex-col gap-2 ${dimmed ? "opacity-50" : ""}`}
      key={justInitialized ? `init-${effectSeq}` : undefined}
    >
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>
          {repo.initialized ? (
            <>
              📁 projeto/ <span className={`text-emerald-400 ${justInitialized ? "repo-pop" : ""}`}>· repositório Git (.git)</span>
            </>
          ) : (
            "📁 projeto/ · ainda não é um repositório Git"
          )}
        </span>
        {repo.initialized && <span>branch: main</span>}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Column title="Diretório de trabalho" subtitle="arquivos que você vê e edita">
          {workFiles.length === 0 && <Empty text="pasta vazia" />}
          {workFiles.map((p) => {
            const badge = !repo.initialized ? undefined : untracked.has(p) ? "não rastreado" : modified.has(p) ? "modificado" : undefined;
            const tone = untracked.has(p) && repo.initialized
              ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
              : modified.has(p)
                ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                : "border-slate-600 bg-slate-800/60 text-slate-200";
            return <FileChip key={`${p}-${touchedPaths.has(p) ? effectSeq : 0}`} path={p} badge={badge} tone={tone} animate={touchedPaths.has(p)} />;
          })}
        </Column>

        <div className="hidden items-center text-slate-600 sm:flex" aria-hidden>
          →<span className="sr-only">git add</span>
        </div>

        <Column title="Staging area" subtitle="o que vai no próximo commit">
          {!repo.initialized && <Empty text="só existe depois do git init" />}
          {repo.initialized && indexFiles.length === 0 && <Empty text="vazia" />}
          {indexFiles.map((p) => {
            const change = stagedChange.get(p);
            const tone = change
              ? "border-sky-500/50 bg-sky-500/10 text-sky-200"
              : "border-slate-700 bg-transparent text-slate-500";
            return (
              <FileChip
                key={`${p}-${addedPaths.has(p) ? effectSeq : 0}`}
                path={p}
                badge={change === "new file" ? "novo" : change === "modified" ? "alterado" : "igual ao commit"}
                tone={tone}
                animate={addedPaths.has(p)}
              />
            );
          })}
        </Column>

        <div className="hidden items-center text-slate-600 sm:flex" aria-hidden>
          →<span className="sr-only">git commit</span>
        </div>

        <Column title="Histórico" subtitle="commits gravados, do mais novo ao mais antigo">
          {!repo.initialized && <Empty text="só existe depois do git init" />}
          {repo.initialized && commits.length === 0 && <Empty text="nenhum commit ainda" />}
          {commits.map((c, i) => (
            <li
              key={c.id}
              className={`relative rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-xs text-emerald-100 ${newCommit && i === 0 ? "repo-slide" : ""}`}
            >
              <div className="flex items-center justify-between gap-2 font-mono">
                <span className="text-emerald-300">● {c.id}</span>
                {i === 0 && <span className="rounded bg-emerald-400/20 px-1 text-[10px]">HEAD → main</span>}
              </div>
              <div className="truncate">{c.message}</div>
              <div className="truncate text-[10px] text-emerald-300/70">{Object.keys(c.snapshot).sort().join(", ")}</div>
            </li>
          ))}
        </Column>
      </div>
      {repo.initialized && Object.keys(head).length === 0 && indexFiles.length > 0 && (
        <p className="text-[11px] text-slate-500">Dica visual: o que está na staging area entra no próximo git commit.</p>
      )}
    </section>
  );
}
