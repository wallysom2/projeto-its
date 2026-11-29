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
  | { type: "commit"; id: string }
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
  "branch",
  "checkout",
  "switch",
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
  "  git log [--oneline]       mostra o histórico de commits",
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
  if (!["status", "add", "commit", "log"].includes(sub)) {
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
    default:
      return gitLog(state, rest);
  }
}

function gitInit(state: RepoState): RunResult {
  if (state.initialized) return ok(state, [out(`Reinitialized existing Git repository in ${REPO_PATH}`)]);
  return ok({ ...state, initialized: true }, [out(`Initialized empty Git repository in ${REPO_PATH}`)], [{ type: "init" }]);
}

function gitStatus(state: RepoState): RunResult {
  const { staged, modified, untracked } = computeStatus(state);
  const lines: Line[] = [out("On branch main")];
  if (state.commits.length === 0) lines.push(out(""), out("No commits yet"));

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

  const parent = state.commits.at(-1);
  const snapshot = { ...state.index };
  const id = commitId(parent?.id, message, snapshot);
  const root = parent ? "" : " (root-commit)";
  const files = staged.length === 1 ? "1 file changed" : `${staged.length} files changed`;
  return ok(
    { ...state, commits: [...state.commits, { id, message, snapshot }] },
    [out(`[main${root} ${id}] ${message}`), out(` ${files}`)],
    [{ type: "commit", id }],
  );
}

function gitLog(state: RepoState, args: string[]): RunResult {
  if (state.commits.length === 0) {
    return fail(state, [
      err("fatal: your current branch 'main' does not have any commits yet"),
      explain("O histórico está vazio. Faça o primeiro commit com git add e git commit."),
    ]);
  }
  const oneline = args.includes("--oneline");
  const lines: Line[] = [];
  const commits = [...state.commits].reverse();
  commits.forEach((c, i) => {
    const head = i === 0 ? " (HEAD -> main)" : "";
    if (oneline) {
      lines.push(out(`${c.id}${head} ${c.message}`));
    } else {
      if (i > 0) lines.push(out(""));
      lines.push(out(`commit ${c.id}${head}`), out(""), out(`    ${c.message}`));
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
