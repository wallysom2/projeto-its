import type { Commit, RepoState } from "@/simulator/repo";

const COLORS = ["var(--lane-feature)", "var(--area-stage)", "var(--area-remote)", "var(--danger)"];

function depthOf(commit: Commit, byId: Map<string, Commit>, cache: Map<string, number>): number {
  const cached = cache.get(commit.id);
  if (cached !== undefined) return cached;
  const parents = [commit.parentId, commit.mergeParentId]
    .map((id) => (id ? byId.get(id) : undefined))
    .filter((parent): parent is Commit => Boolean(parent));
  const depth = parents.length ? Math.max(...parents.map((parent) => depthOf(parent, byId, cache))) + 1 : 0;
  cache.set(commit.id, depth);
  return depth;
}

/** O grafo aparece sozinho quando há mais de uma branch ou algum merge. */
export function graphIsInteresting(repo: RepoState): boolean {
  return Object.keys(repo.branches).length > 1 || repo.commits.some((commit) => commit.mergeParentId);
}

/** Grafo didático das branches: cada commit fica na faixa da branch em que nasceu. */
export function BranchGraph({ repo }: { repo: RepoState }) {
  if (!repo.initialized) return null;

  const byId = new Map(repo.commits.map((commit) => [commit.id, commit] as const));
  // Inclui branches já apagadas: os commits delas continuam na história, na faixa em que nasceram.
  const names = new Set([...Object.keys(repo.branches), ...repo.commits.map((commit) => commit.branch)]);
  const branches = [...names].sort((a, b) => (a === "main" ? -1 : b === "main" ? 1 : a.localeCompare(b)));
  const lane = new Map(branches.map((name, index) => [name, index] as const));
  const depth = new Map<string, number>();
  const maxDepth = Math.max(0, ...repo.commits.map((commit) => depthOf(commit, byId, depth)));
  const width = Math.max(360, 96 + maxDepth * 116 + 170);
  const height = Math.max(112, 54 + branches.length * 56);
  const position = (commit: Commit) => ({
    x: 48 + (depth.get(commit.id) ?? 0) * 116,
    y: 48 + (lane.get(commit.branch) ?? 0) * 56,
  });
  const color = (branch: string) => {
    if (branch === "main") return "var(--lane-main)";
    const index = Math.max(0, branches.indexOf(branch) - 1);
    return COLORS[index % COLORS.length] ?? "var(--lane-feature)";
  };
  const edge = (from: Commit, to: Commit, stroke: string, dashed = false) => {
    const a = position(from);
    const b = position(to);
    const middle = (a.x + b.x) / 2;
    return (
      <path
        key={`edge-${from.id}-${to.id}`}
        d={`M ${a.x + 8} ${a.y} C ${middle} ${a.y}, ${middle} ${b.y}, ${b.x - 8} ${b.y}`}
        fill="none"
        stroke={stroke}
        strokeWidth="3"
        strokeDasharray={dashed ? "5 4" : undefined}
        opacity="0.72"
      />
    );
  };

  return (
    <section className="rm-panel overflow-hidden" aria-label="Grafo de commits e branches">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <span className="rm-eyebrow">Histórico visual</span>
          <h3 className="m-0 text-sm font-semibold">Branches e commits</h3>
        </div>
        <span className="rounded-full border border-accent/30 bg-accent-tint px-2.5 py-1 text-xs font-medium text-accent">
          HEAD → {repo.head}
        </span>
      </div>
      <div className="overflow-x-auto p-3" aria-live="polite">
        {repo.commits.length === 0 ? (
          <p className="m-0 px-2 py-4 text-sm text-ink-muted">O grafo aparece quando o repositório tiver um commit.</p>
        ) : (
          <svg
            className="block"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${repo.commits.length} commits em ${branches.length} branches`}
          >
            {repo.commits.map((commit) => {
              const parent = commit.parentId ? byId.get(commit.parentId) : undefined;
              const merged = commit.mergeParentId ? byId.get(commit.mergeParentId) : undefined;
              return (
                <g key={`edges-${commit.id}`}>
                  {parent && edge(parent, commit, color(commit.branch))}
                  {merged && edge(merged, commit, color(merged.branch), true)}
                </g>
              );
            })}
            {branches.map((name) => {
              if (repo.branches[name] !== null) return null;
              const y = 48 + (lane.get(name) ?? 0) * 56;
              return (
                <text key={`unborn-${name}`} x="48" y={y + 4} fill="var(--ink-muted)" fontSize="12">
                  {name} · sem commits
                </text>
              );
            })}
            {repo.commits.map((commit) => {
              const point = position(commit);
              const labels = [
                ...Object.entries(repo.branches).filter(([, id]) => id === commit.id).map(([name]) => ({ name, remote: false })),
                ...Object.entries(repo.tracking).filter(([, id]) => id === commit.id).map(([name]) => ({ name: `origin/${name}`, remote: true })),
              ];
              return (
                <g key={commit.id}>
                  <circle cx={point.x} cy={point.y} r="8" fill={color(commit.branch)} stroke="var(--surface)" strokeWidth="3" />
                  {commit.mergeParentId && <circle cx={point.x} cy={point.y} r="3" fill="var(--surface)" />}
                  <text x={point.x} y={point.y + 23} textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">
                    {commit.id}
                  </text>
                  {labels.map(({ name, remote }, index) => {
                    const labelWidth = Math.max(42, name.length * 7 + 16);
                    const refY = point.y - 18 - index * 21;
                    const stroke = remote ? "var(--area-remote)" : color(name);
                    return (
                      <g key={`${commit.id}-${name}`}>
                        <rect
                          x={point.x - labelWidth / 2}
                          y={refY - 11}
                          width={labelWidth}
                          height="17"
                          rx="8"
                          fill={remote ? "var(--surface)" : stroke}
                          stroke={remote ? stroke : undefined}
                          strokeDasharray={remote ? "3 2" : undefined}
                        />
                        <text x={point.x} y={refY + 1} textAnchor="middle" fill={remote ? stroke : "white"} fontSize="10" fontWeight="600">
                          {name}
                          {!remote && name === repo.head ? " ◂" : ""}
                        </text>
                      </g>
                    );
                  })}
                  <title>{`${commit.message} · branch ${commit.branch}${commit.mergeParentId ? " · merge" : ""}`}</title>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <p className="m-0 border-t border-line px-4 py-2 text-xs text-ink-muted">
        Cada nome é um ponteiro para um commit. O marcador ◂ indica onde o HEAD está; nomes tracejados (origin/…) são a última posição conhecida do remoto
        {repo.commits.some((c) => c.mergeParentId) ? "; a linha tracejada entre commits mostra o histórico que foi juntado num merge." : "."}
      </p>
    </section>
  );
}
