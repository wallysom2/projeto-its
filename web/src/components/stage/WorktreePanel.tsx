import { computeStatus, MAIN_TREE, type RepoState } from "@/simulator/repo";

interface TreeRow {
  path: string;
  branch: string;
  tip: string | null;
  clean: boolean;
  current: boolean;
}

/** Todas as árvores de trabalho (a atual e as outras), com a pasta principal primeiro. */
function rowsFor(repo: RepoState): TreeRow[] {
  const trees = [{ path: repo.cwd, branch: repo.head, workingDir: repo.workingDir, index: repo.index }, ...repo.worktrees];
  return trees
    .map((tree) => {
      const status = computeStatus({ ...repo, workingDir: tree.workingDir, index: tree.index, head: tree.branch });
      return {
        path: tree.path,
        branch: tree.branch,
        tip: repo.branches[tree.branch] ?? null,
        clean: status.staged.length === 0 && status.modified.length === 0 && status.untracked.length === 0,
        current: tree.path === repo.cwd,
      };
    })
    .sort((a, b) => (a.path === MAIN_TREE ? -1 : b.path === MAIN_TREE ? 1 : 0));
}

/** Pastas abertas para o mesmo repositório: cada uma com a sua branch, todas com o mesmo histórico. */
export function WorktreePanel({ repo }: { repo: RepoState }) {
  if (repo.worktrees.length === 0) return null;
  const rows = rowsFor(repo);
  return (
    <section className="rm-panel overflow-hidden" aria-label="Árvores de trabalho">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <span className="rm-eyebrow">Mesmo repositório, várias pastas</span>
          <h3 className="m-0 text-sm font-semibold">Árvores de trabalho</h3>
        </div>
        <span className="rounded-full border border-accent/30 bg-accent-tint px-2.5 py-1 text-xs font-medium text-accent">
          você está em ~/{repo.cwd}
        </span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-2 p-3">
        {rows.map((row) => (
          <li
            key={row.path}
            data-k={`tree:${row.path}`}
            className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm ${
              row.current ? "border-accent bg-accent-tint" : "border-line bg-surface"
            }`}
            aria-current={row.current ? "true" : undefined}
          >
            <code className="font-mono text-[13px] font-semibold">~/{row.path}</code>
            <span className="rounded-full bg-surface-sunk px-2 py-0.5 font-mono text-xs">{row.branch}</span>
            <span className="font-mono text-xs text-ink-muted">{row.tip ?? "sem commits"}</span>
            <span className={`ml-auto text-xs ${row.clean ? "text-success" : "text-warning"}`}>
              {row.current && <span className="mr-2 font-semibold text-accent">◂ aqui</span>}
              {row.clean ? "limpa" : "com mudanças"}
            </span>
          </li>
        ))}
      </ul>
      <p className="m-0 border-t border-line px-4 py-2 text-xs text-ink-muted">
        Cada pasta tem os próprios arquivos e o próprio HEAD, mas todas usam o mesmo histórico: um commit feito em uma aparece nas outras.
      </p>
    </section>
  );
}
