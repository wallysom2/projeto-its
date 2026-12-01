// Estado do repositório simulado (spec 03). Tudo em memória, sem efeitos colaterais.

export type Snapshot = Record<string, string>;

export interface Commit {
  id: string;
  message: string;
  snapshot: Snapshot;
  parentId: string | null;
  branch: string;
}

export interface RepoState {
  initialized: boolean;
  workingDir: Snapshot;
  /** Staging area: representa o próximo commit inteiro, como o índice do Git. */
  index: Snapshot;
  commits: Commit[];
  /** Ponteiros locais: nome da branch → commit mais recente. */
  branches: Record<string, string | null>;
  /** Branch atualmente apontada pelo HEAD. */
  head: string;
}

export function emptyRepo(files: Snapshot = {}): RepoState {
  return { initialized: false, workingDir: { ...files }, index: {}, commits: [], branches: {}, head: "main" };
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
