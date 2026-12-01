// Estado do repositório simulado (spec 03). Tudo em memória, sem efeitos colaterais.

export type Snapshot = Record<string, string>;

export interface Commit {
  id: string;
  message: string;
  snapshot: Snapshot;
  parentId: string | null;
  /** Segundo pai, só em commits de merge. */
  mergeParentId?: string;
  branch: string;
}

/** Repositório hospedado na "internet" (simulação de um GitHub), identificado pela URL. */
export interface RemoteRepo {
  url: string;
  commits: Commit[];
  branches: Record<string, string | null>;
}

/** Árvore de trabalho ligada ao mesmo repositório (git worktree). */
export interface Worktree {
  /** Nome da pasta, ex.: "projeto-hotfix". */
  path: string;
  branch: string;
  workingDir: Snapshot;
  index: Snapshot;
}

export interface RepoState {
  initialized: boolean;
  workingDir: Snapshot;
  /** Staging area: representa o próximo commit inteiro, como o índice do Git. */
  index: Snapshot;
  commits: Commit[];
  /** Ponteiros locais: nome da branch → commit mais recente. */
  branches: Record<string, string | null>;
  /** Branch atualmente apontada pelo HEAD (da árvore de trabalho atual). */
  head: string;
  /** Repositórios hospedados que existem na simulação, por URL. */
  hosted: Record<string, RemoteRepo>;
  /** URL do remoto "origin", se foi configurado (git remote add ou git clone). */
  origin: string | null;
  /** Última posição conhecida das branches do origin (origin/main...). */
  tracking: Record<string, string | null>;
  /** Branches locais que acompanham a de mesmo nome no origin (git push -u ou git clone). */
  upstream: string[];
  /** Pasta (árvore de trabalho) em que o terminal está. */
  cwd: string;
  /** As outras árvores de trabalho; a atual fica nos campos workingDir, index e head. */
  worktrees: Worktree[];
}

export const MAIN_TREE = "projeto";

export function emptyRepo(files: Snapshot = {}, hosted: Record<string, RemoteRepo> = {}): RepoState {
  return {
    initialized: false,
    workingDir: { ...files },
    index: {},
    commits: [],
    branches: {},
    head: "main",
    hosted,
    origin: null,
    tracking: {},
    upstream: [],
    cwd: MAIN_TREE,
    worktrees: [],
  };
}

/** Publica o histórico de um repositório numa URL (cenário: alguém já subiu o projeto). */
export function hostRepo(url: string, source: RepoState): RemoteRepo {
  return { url, commits: source.commits.map((c) => ({ ...c })), branches: { ...source.branches } };
}

/** Todos os commits alcançáveis a partir de `id`, seguindo os dois pais dos merges. */
export function ancestors(commits: readonly Commit[], id: string | null): Set<string> {
  const byId = new Map(commits.map((c) => [c.id, c] as const));
  const seen = new Set<string>();
  const stack = id ? [id] : [];
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next)) continue;
    seen.add(next);
    const commit = byId.get(next);
    if (commit?.parentId) stack.push(commit.parentId);
    if (commit?.mergeParentId) stack.push(commit.mergeParentId);
  }
  return seen;
}

/** Quem está com cada branch em uso: a árvore atual e as outras. */
export function checkedOutAt(state: RepoState): Record<string, string> {
  const at: Record<string, string> = { [state.head]: state.cwd };
  for (const tree of state.worktrees) at[tree.branch] = tree.path;
  return at;
}

export function headCommit(state: RepoState): Commit | null {
  const id = state.branches[state.head];
  return id ? state.commits.find((commit) => commit.id === id) ?? null : null;
}

export function headSnapshot(state: RepoState): Snapshot {
  if (state.initialized) return headCommit(state)?.snapshot ?? {};
  return state.commits.at(-1)?.snapshot ?? {};
}

export interface FileStatus {
  /** Diferenças entre o índice e o último commit. */
  staged: { path: string; change: "new file" | "modified" }[];
  /** Arquivos rastreados cujo conteúdo no diretório difere do índice. */
  modified: string[];
  /** Arquivos que não estão no índice. */
  untracked: string[];
}

export function computeStatus(state: RepoState): FileStatus {
  const head = headSnapshot(state);
  const staged = Object.keys(state.index)
    .filter((p) => head[p] !== state.index[p])
    .sort()
    .map((path) => ({ path, change: path in head ? ("modified" as const) : ("new file" as const) }));
  const modified = Object.keys(state.workingDir)
    .filter((p) => p in state.index && state.index[p] !== state.workingDir[p])
    .sort();
  const untracked = Object.keys(state.workingDir)
    .filter((p) => !(p in state.index))
    .sort();
  return { staged, modified, untracked };
}

/** Id de 7 caracteres, determinístico (mesmo histórico → mesmo id), para testes estáveis. */
export function commitId(parentId: string | undefined, message: string, snapshot: Snapshot): string {
  const input = `${parentId ?? ""}\n${message}\n${JSON.stringify(Object.entries(snapshot).sort())}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x1b873593;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ c, 0x5bd1e995);
  }
  const hex = (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
  return hex.slice(0, 7);
}
