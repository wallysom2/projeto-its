// Interpretador do terminal didático (spec 03).
// Contrato: run(state, input) → { state, lines, effects } — função pura.
import { commitId, computeStatus, emptyRepo, headSnapshot, type RepoState, type Snapshot } from "./repo";

export const MAX_COMMAND_LENGTH = 200;
const REPO_PATH = "/projeto/.git/";

export type LineKind = "stdout" | "stderr" | "explain";

export interface Line {
  kind: LineKind;
  text: string;
}

/** Efeitos usados pela interface para animar a mudança. */
export type Effect =
  | { type: "init" }
  | { type: "add"; paths: string[] }
  | { type: "commit"; id: string; branch: string }
  | { type: "branchCreate"; name: string; commitId: string | null }
  | { type: "branchSwitch"; from: string; to: string }
  | { type: "file"; path: string }
  | { type: "clear" };

export interface RunResult {
  state: RepoState;
  lines: Line[];
  effects: Effect[];
  /** true quando o comando falhou (mensagem de erro didática). */
  error: boolean;
}

const out = (text: string): Line => ({ kind: "stdout", text });
const err = (text: string): Line => ({ kind: "stderr", text });
const explain = (text: string): Line => ({ kind: "explain", text });

const ok = (state: RepoState, lines: Line[], effects: Effect[] = []): RunResult => ({
  state,
  lines,
  effects,
  error: false,
});
const fail = (state: RepoState, lines: Line[]): RunResult => ({ state, lines, effects: [], error: true });

/** Comandos Git reais que serão ensinados em outros conceitos. */
const GIT_OUTSIDE_MVP = new Set([
  "checkout",
  "merge",
  "push",
  "pull",
  "fetch",
  "clone",
  "remote",
  "worktree",
  "diff",
  "reset",
  "restore",
  "rm",
  "mv",
  "stash",
  "rebase",
  "tag",
]);

export const HELP_TEXT = [
  "Comandos Git deste simulador:",
  "  git init                  cria um repositório nesta pasta",
  "  git status                mostra o estado dos arquivos",
  "  git add <arquivo> | .     prepara arquivos para o próximo commit",
  '  git commit -m "mensagem"  grava um commit com o que está preparado',
  "  git log [--oneline] [--all] mostra commits da branch atual ou de todas",
  "  git branch [nome]        lista branches ou cria uma branch",
  "  git switch <nome>        muda para uma branch",
  "  git switch -c <nome>     cria e muda para uma branch",
  "Comandos auxiliares:",
  "  ls                        lista os arquivos da pasta",
  "  touch <arquivo>           cria um arquivo vazio",
  "  edit <arquivo>            simula uma edição no arquivo",
  "  clear                     limpa a tela",
];

/** Separa a entrada em palavras, respeitando aspas simples e duplas. */
export function tokenize(input: string): string[] | null {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;
  let hasToken = false;
  for (const ch of input) {
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      hasToken = true;
    } else if (/\s/.test(ch)) {
      if (hasToken) tokens.push(current);
      current = "";
      hasToken = false;
    } else {
      current += ch;
      hasToken = true;
    }
  }
  if (quote) return null; // aspas não fechadas
  if (hasToken) tokens.push(current);
  return tokens;
}

export function run(state: RepoState, input: string): RunResult {
  const trimmed = input.trim();
  if (trimmed === "") return ok(state, []);
  if (trimmed.length > MAX_COMMAND_LENGTH) {
    return fail(state, [err(`Comando muito longo (máximo de ${MAX_COMMAND_LENGTH} caracteres).`)]);
  }

  const tokens = tokenize(trimmed);
  if (!tokens) {
    return fail(state, [err("Aspas não fechadas."), explain("Feche as aspas da mensagem, por exemplo: git commit -m \"minha mensagem\".")]);
  }

  const [cmd, ...args] = tokens;
  switch (cmd) {
    case "git":
      return runGit(state, args);
    case "ls":
      return ok(state, Object.keys(state.workingDir).sort().map(out));
    case "touch":
      return touch(state, args);
    case "edit":
      return edit(state, args);
    case "help":
      return ok(state, HELP_TEXT.map(out));
    case "clear":
      return ok(state, [], [{ type: "clear" }]);
    default:
      return fail(state, [err(`${cmd}: command not found`), explain("Comando não reconhecido neste simulador. Digite help.")]);
  }
}

function touch(state: RepoState, args: string[]): RunResult {
  const [path] = args;
  if (!path) return fail(state, [err("touch: missing file operand"), explain("Informe o nome do arquivo, por exemplo: touch notas.txt")]);
  if (path in state.workingDir) return ok(state, []); // como no shell: não altera o conteúdo
  return ok({ ...state, workingDir: { ...state.workingDir, [path]: "" } }, [], [{ type: "file", path }]);
}

function edit(state: RepoState, args: string[]): RunResult {
  const [path] = args;
  if (!path) return fail(state, [err("edit: informe um arquivo"), explain("Exemplo: edit README.md")]);
  if (!(path in state.workingDir)) {
    return fail(state, [err(`edit: ${path}: arquivo não encontrado`), explain("Crie o arquivo antes com touch.")]);
  }
  const previous = state.workingDir[path];
  const editNumber = previous.split("\n").filter((l) => l.startsWith("// edição")).length + 1;
  const content = `${previous}${previous ? "\n" : ""}// edição ${editNumber}`;
  return ok(
    { ...state, workingDir: { ...state.workingDir, [path]: content } },
    [out(`${path} foi editado.`)],
    [{ type: "file", path }],
  );
}

function runGit(state: RepoState, args: string[]): RunResult {
  const [sub, ...rest] = args;
  if (!sub) return ok(state, [out("usage: git <command> [<args>]"), explain("Digite help para ver os comandos disponíveis.")]);

  if (sub === "init") return gitInit(state);

  if (GIT_OUTSIDE_MVP.has(sub)) {
    return fail(state, [explain(`O comando git ${sub} existe, mas será ensinado em outro conceito.`)]);
  }
  if (!["status", "add", "commit", "log", "branch", "switch"].includes(sub)) {
    return fail(state, [
      err(`git: '${sub}' is not a git command. See 'git --help'.`),
      explain("Esse subcomando não existe ou não é suportado aqui. Digite help."),
    ]);
  }

  if (!state.initialized) {
    return fail(state, [
      err("fatal: not a git repository (or any of the parent directories): .git"),
      explain("Você ainda não criou um repositório aqui. Use git init."),
    ]);
  }

  switch (sub) {
    case "status":
      return gitStatus(state);
    case "add":
      return gitAdd(state, rest);
    case "commit":
      return gitCommit(state, rest);
    case "branch":
      return gitBranch(state, rest);
    case "switch":
      return gitSwitch(state, rest);
    case "log":
      return gitLog(state, rest);
    default:
      return fail(state, [err(`git: '${sub}' is not supported`), explain("Digite help para ver os comandos disponíveis.")]);
  }
}

function gitInit(state: RepoState): RunResult {
  if (state.initialized) return ok(state, [out(`Reinitialized existing Git repository in ${REPO_PATH}`)]);
  return ok(
    { ...state, initialized: true, branches: { main: null }, head: "main" },
    [out(`Initialized empty Git repository in ${REPO_PATH}`)],
    [{ type: "init" }],
  );
}

function gitStatus(state: RepoState): RunResult {
  const { staged, modified, untracked } = computeStatus(state);
  const lines: Line[] = [out(`On branch ${state.head}`)];
  if (!state.branches[state.head]) lines.push(out(""), out("No commits yet"));

  if (staged.length) {
    lines.push(out(""), out("Changes to be committed:"));
    for (const s of staged) lines.push(out(`\t${(s.change + ":").padEnd(12)}${s.path}`));
  }
  if (modified.length) {
    lines.push(out(""), out("Changes not staged for commit:"));
    for (const p of modified) lines.push(out(`\t${"modified:".padEnd(12)}${p}`));
  }
  if (untracked.length) {
    lines.push(out(""), out("Untracked files:"));
    for (const p of untracked) lines.push(out(`\t${p}`));
  }

  lines.push(out(""));
  if (!staged.length && !modified.length && !untracked.length) {
    lines.push(out("nothing to commit, working tree clean"));
  } else if (!staged.length) {
    lines.push(out('no changes added to commit (use "git add")'));
  }
  return ok(state, lines);
}

function gitAdd(state: RepoState, args: string[]): RunResult {
  if (args.length === 0) {
    return fail(state, [
      err("Nothing specified, nothing added."),
      explain("Diga qual arquivo preparar, por exemplo: git add README.md (ou git add . para todos)."),
    ]);
  }

  const targets = args.includes(".") ? Object.keys(state.workingDir) : args;
  for (const path of targets) {
    if (!(path in state.workingDir)) {
      return fail(state, [
        err(`fatal: pathspec '${path}' did not match any files`),
        explain(`Não existe um arquivo chamado ${path} nesta pasta. Use ls para ver os arquivos.`),
      ]);
    }
  }

  const changed = targets.filter((p) => state.index[p] !== state.workingDir[p]).sort();
  if (changed.length === 0) return ok(state, []);

  const index = { ...state.index };
  for (const p of changed) index[p] = state.workingDir[p];
  return ok({ ...state, index }, [], [{ type: "add", paths: changed }]);
}

function gitCommit(state: RepoState, args: string[]): RunResult {
  const mIndex = args.indexOf("-m");
  const message = mIndex >= 0 ? args[mIndex + 1] : undefined;
  if (mIndex < 0 || message === undefined || message.trim() === "") {
    return fail(state, [
      err(mIndex < 0 ? "error: a commit message is required" : "error: switch `m' requires a value"),
      explain('Todo commit precisa de uma mensagem. Use: git commit -m "descreva a mudança".'),
    ]);
  }

  const { staged, modified, untracked } = computeStatus(state);
  if (staged.length === 0) {
    const hasPending = modified.length > 0 || untracked.length > 0;
    return fail(state, [
      err(hasPending ? 'nothing added to commit but untracked or modified files present (use "git add")' : "nothing to commit, working tree clean"),
      explain(
        hasPending
          ? "Nada foi preparado para o commit. Use git add antes de git commit."
          : "Não há mudanças para gravar: tudo já está no último commit.",
      ),
    ]);
  }

  const parentId = state.branches[state.head] ?? null;
  const snapshot = { ...state.index };
  const id = commitId(parentId ?? undefined, message, snapshot);
  const root = parentId ? "" : " (root-commit)";
  const files = staged.length === 1 ? "1 file changed" : `${staged.length} files changed`;
  return ok(
    {
      ...state,
      commits: [...state.commits, { id, message, snapshot, parentId, branch: state.head }],
      branches: { ...state.branches, [state.head]: id },
    },
    [out(`[${state.head}${root} ${id}] ${message}`), out(` ${files}`)],
    [{ type: "commit", id, branch: state.head }],
  );
}

function validBranchName(name: string): boolean {
  return Boolean(name) && !name.startsWith("-") && !name.endsWith("/") && !name.includes("..") && !name.includes("//") && /^[A-Za-z0-9._/-]+$/.test(name);
}

function gitBranch(state: RepoState, args: string[]): RunResult {
  if (args.length === 0) {
    return ok(state, Object.keys(state.branches).sort().map((name) => out(`${name === state.head ? "* " : "  "}${name}`)));
  }
  const [name] = args;
  if (args.length !== 1 || !name || !validBranchName(name)) {
    return fail(state, [err("fatal: invalid branch name"), explain("Use git branch seguido de um nome simples, como git branch feature/login.")]);
  }
  if (name in state.branches) {
    return fail(state, [err(`fatal: a branch named '${name}' already exists`), explain("Escolha outro nome ou use git switch para mudar para a branch existente.")]);
  }
  const commitId = state.branches[state.head] ?? null;
  return ok(
    { ...state, branches: { ...state.branches, [name]: commitId } },
    [out(`Branch '${name}' created at ${commitId ?? "HEAD"}`)],
    [{ type: "branchCreate", name, commitId }],
  );
}

function gitSwitch(state: RepoState, args: string[]): RunResult {
  const create = args[0] === "-c";
  const name = create ? args[1] : args[0];
  if (args.length !== (create ? 2 : 1) || !name || !validBranchName(name)) {
    return fail(state, [err("usage: git switch [-c] <branch>"), explain("Use git switch feature/login ou git switch -c feature/login para criar e mudar de branch.")]);
  }
  if (create && name in state.branches) {
    return fail(state, [err(`fatal: a branch named '${name}' already exists`), explain("Escolha outro nome ou use git switch para mudar para ela.")]);
  }
  if (!create && !(name in state.branches)) {
    return fail(state, [err(`fatal: invalid reference: ${name}`), explain("Essa branch não existe. Crie-a com git branch ou git switch -c.")]);
  }
  if (!create && name === state.head) return ok(state, [out(`Already on '${name}'`)]);

  const status = computeStatus(state);
  if (!create && (status.staged.length || status.modified.length || status.untracked.length)) {
    return fail(state, [err("error: local changes would be overwritten by checkout"), explain("Guarde ou prepare suas mudanças antes de trocar de branch.")]);
  }

  const from = state.head;
  const commitId = create ? (state.branches[from] ?? null) : (state.branches[name] ?? null);
  const targetSnapshot = commitId ? state.commits.find((commit) => commit.id === commitId)?.snapshot ?? {} : {};
  const branches = create ? { ...state.branches, [name]: commitId } : state.branches;
  const workingDir = create ? state.workingDir : targetSnapshot;
  const index = create ? state.index : targetSnapshot;
  const switchLine = create ? `Switched to a new branch '${name}'` : `Switched to branch '${name}'`;
  return ok(
    { ...state, branches, head: name, workingDir: { ...workingDir }, index: { ...index } },
    [out(switchLine)],
    [
      ...(create ? [{ type: "branchCreate" as const, name, commitId }] : []),
      { type: "branchSwitch", from, to: name },
    ],
  );
}

function gitLog(state: RepoState, args: string[]): RunResult {
  const all = args.includes("--all");
  let commits = [...state.commits];
  if (!all) {
    const byId = new Map(state.commits.map((commit) => [commit.id, commit]));
    const reachable: typeof state.commits = [];
    let currentId = state.branches[state.head] ?? null;
    while (currentId) {
      const commit = byId.get(currentId);
      if (!commit) break;
      reachable.push(commit);
      currentId = commit.parentId;
    }
    commits = reachable;
  }
  if (commits.length === 0) {
    return fail(state, [
      err(`fatal: your current branch '${state.head}' does not have any commits yet`),
      explain("O histórico está vazio. Faça o primeiro commit com git add e git commit."),
    ]);
  }
  const oneline = args.includes("--oneline");
  const lines: Line[] = [];
  if (all) commits.reverse();
  commits.forEach((c, i) => {
    const refs = Object.entries(state.branches)
      .filter(([, id]) => id === c.id)
      .map(([name]) => `${name === state.head ? "HEAD -> " : ""}${name}`);
    const refText = refs.length ? ` (${refs.join(", ")})` : "";
    if (oneline) {
      lines.push(out(`${c.id}${refText} ${c.message}`));
    } else {
      if (i > 0) lines.push(out(""));
      lines.push(out(`commit ${c.id}${refText}`), out(""), out(`    ${c.message}`));
    }
  });
  return ok(state, lines);
}

/** Monta um estado executando comandos a partir dos arquivos dados. Falha se algum comando der erro. */
export function replay(files: Snapshot, ...commands: string[]): RepoState {
  let state = emptyRepo(files);
  for (const command of commands) {
    const result = run(state, command);
    if (result.error) throw new Error(`Estado inválido: "${command}" falhou`);
    state = result.state;
  }
  return state;
}

// Reexporta utilidades úteis para a interface.
export { computeStatus, headSnapshot };
