import type { Commit, RepoState } from "@/simulator/repo";

const COLORS = ["var(--lane-feature)", "var(--area-stage)", "var(--area-remote)", "var(--danger)"];

function depthOf(commit: Commit, byId: Map<string, Commit>, cache: Map<string, number>): number {
  const cached = cache.get(commit.id);
  if (cached !== undefined) return cached;
  const parent = commit.parentId ? byId.get(commit.parentId) : undefined;
  const depth = parent ? depthOf(parent, byId, cache) + 1 : 0;
  cache.set(commit.id, depth);
  return depth;
}

/** Grafo didático das branches: cada commit fica na faixa da branch em que nasceu. */
export function BranchGraph({ repo }: { repo: RepoState }) {
  if (!repo.initialized) return null;

  const byId = new Map(repo.commits.map((commit) => [commit.id, commit] as const));
  const branches = Object.keys(repo.branches).sort((a, b) => (a === "main" ? -1 : b === "main" ? 1 : a.localeCompare(b)));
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
              if (!parent) return null;
              const from = position(parent);
              const to = position(commit);
              const middle = (from.x + to.x) / 2;
              return (
                <path
                  key={`edge-${commit.id}`}
                  d={`M ${from.x + 8} ${from.y} C ${middle} ${from.y}, ${middle} ${to.y}, ${to.x - 8} ${to.y}`}
                  fill="none"
                  stroke={color(commit.branch)}
                  strokeWidth="3"
                  opacity="0.72"
                />
              );
            })}
            {branches.map((name) => {
              const id = repo.branches[name];
              if (id !== null) return null;
              const y = 48 + (lane.get(name) ?? 0) * 56;
              return (
                <text key={`unborn-${name}`} x="48" y={y + 4} fill="var(--ink-muted)" fontSize="12">
                  {name} · sem commits
                </text>
              );
            })}
            {repo.commits.map((commit) => {
              const point = position(commit);
              const refs = Object.entries(repo.branches).filter(([, id]) => id === commit.id);
              return (
                <g key={commit.id}>
                  <circle cx={point.x} cy={point.y} r="8" fill={color(commit.branch)} stroke="var(--surface)" strokeWidth="3" />
                  <text x={point.x} y={point.y + 23} textAnchor="middle" fill="var(--ink-muted)" fontSize="10" fontFamily="monospace">
                    {commit.id}
                  </text>
                  {refs.map(([name], index) => {
                    const labelWidth = Math.max(42, name.length * 7 + 16);
                    const refY = point.y - 18 - index * 21;
                    return (
                      <g key={`${commit.id}-${name}`}>
                        <rect x={point.x - labelWidth / 2} y={refY - 11} width={labelWidth} height="17" rx="8" fill={color(name)} />
                        <text x={point.x} y={refY + 1} textAnchor="middle" fill="white" fontSize="10" fontWeight="600">
                          {name}{name === repo.head ? " ◂" : ""}
                        </text>
                      </g>
                    );
                  })}
                  <title>{`${commit.message} · branch ${commit.branch}`}</title>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <p className="m-0 border-t border-line px-4 py-2 text-xs text-ink-muted">
        Cada nome é um ponteiro para um commit. O marcador ◂ indica onde o HEAD está.
      </p>
    </section>
  );
}
