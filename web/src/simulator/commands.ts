// Interpretador do terminal didático (spec 03).
// Contrato: run(state, input) → { state, lines, effects } — função pura.
import {
  ancestors,
  checkedOutAt,
  type Commit,
  commitId,
  computeStatus,
  emptyRepo,
  headSnapshot,
  MAIN_TREE,
  type RepoState,
  type Snapshot,
  type Worktree,
} from "./repo";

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
  | { type: "branchDelete"; name: string }
  | { type: "clone"; url: string; ids: string[] }
  | { type: "remoteAdd"; name: string; url: string }
  | { type: "push"; branch: string; from: string | null; to: string; ids: string[] }
  | { type: "pull"; branch: string; kind: MergeKind; ids: string[]; id?: string }
  | { type: "merge"; into: string; from: string; kind: MergeKind; id?: string }
  | { type: "worktreeAdd"; path: string; branch: string }
  | { type: "worktreeRemove"; path: string }
  | { type: "cd"; from: string; to: string }
  | { type: "file"; path: string }
  | { type: "clear" };

export type MergeKind = "up-to-date" | "fast-forward" | "merge";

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
  "fetch",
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
  "  git branch -d <nome>     apaga uma branch já integrada",
  "  git merge [--no-ff] <branch>  traz os commits de outra branch para a atual",
  "  git clone <url>           copia um repositório remoto para esta pasta",
  "  git remote add origin <url>  conecta o projeto a um remoto; git remote -v lista",
  "  git push [-u origin <branch>]  envia seus commits ao remoto",
  "  git pull [origin <branch>]     traz os commits novos do remoto",
  "  git worktree add [-b <nova>] <pasta> [<branch>]  abre outra pasta de trabalho",
  "  git worktree list | remove <pasta>",
  "  cd <pasta>                muda de árvore de trabalho (ex.: cd ../projeto-hotfix)",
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
    case "cd":
      return cd(state, args);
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
  if (sub === "clone") return gitClone(state, rest);

  if (GIT_OUTSIDE_MVP.has(sub)) {
    return fail(state, [explain(`O comando git ${sub} existe, mas não faz parte deste simulador.`)]);
  }
  if (!["status", "add", "commit", "log", "branch", "switch", "merge", "remote", "push", "pull", "worktree"].includes(sub)) {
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
    case "merge":
      return gitMerge(state, rest);
    case "remote":
      return gitRemote(state, rest);
    case "push":
      return gitPush(state, rest);
    case "pull":
      return gitPull(state, rest);
    case "worktree":
      return gitWorktree(state, rest);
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
  const trackedTip = state.tracking[state.head];
  if (state.origin && state.upstream.includes(state.head) && trackedTip !== undefined) {
    const known = ancestors(state.commits, trackedTip);
    const ahead = [...ancestors(state.commits, state.branches[state.head] ?? null)].filter((id) => !known.has(id)).length;
    if (ahead > 0) {
      lines.push(
        out(`Your branch is ahead of 'origin/${state.head}' by ${ahead} commit${ahead === 1 ? "" : "s"}.`),
        out('  (use "git push" to publish your local commits)'),
      );
    } else {
      lines.push(out(`Your branch is up to date with 'origin/${state.head}'.`));
    }
  }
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
    const elsewhere = checkedOutAt(state);
    const mark = (name: string) => (name === state.head ? "* " : name in elsewhere ? "+ " : "  ");
    return ok(state, Object.keys(state.branches).sort().map((name) => out(`${mark(name)}${name}`)));
  }
  if (args[0] === "-d" || args[0] === "-D") return gitBranchDelete(state, args);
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
  const busyAt = checkedOutAt(state)[name];
  if (!create && busyAt && busyAt !== state.cwd) {
    return fail(state, [
      err(`fatal: '${name}' is already checked out at '~/${busyAt}'`),
      explain("Uma branch só pode estar aberta em uma árvore de trabalho por vez. Use outra branch ou vá até a outra pasta com cd."),
    ]);
  }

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
  const tip = state.branches[state.head] ?? null;
  const reachable = all ? null : ancestors(state.commits, tip);
  const commits = state.commits.filter((commit) => !reachable || reachable.has(commit.id)).reverse();
  if (commits.length === 0) {
    return fail(state, [
      err(`fatal: your current branch '${state.head}' does not have any commits yet`),
      explain("O histórico está vazio. Faça o primeiro commit com git add e git commit."),
    ]);
  }
  const oneline = args.includes("--oneline");
  const lines: Line[] = [];
  commits.forEach((c, i) => {
    const refs = [
      ...Object.entries(state.branches)
        .filter(([, id]) => id === c.id)
        .map(([name]) => `${name === state.head ? "HEAD -> " : ""}${name}`),
      ...Object.entries(state.tracking)
        .filter(([, id]) => id === c.id)
        .map(([name]) => `origin/${name}`),
    ];
    const refText = refs.length ? ` (${refs.join(", ")})` : "";
    if (oneline) {
      lines.push(out(`${c.id}${refText} ${c.message}`));
    } else {
      if (i > 0) lines.push(out(""));
      lines.push(out(`commit ${c.id}${refText}`));
      if (c.mergeParentId && c.parentId) lines.push(out(`Merge: ${c.parentId} ${c.mergeParentId}`));
      lines.push(out(""), out(`    ${c.message}`));
    }
  });
  return ok(state, lines);
}

// ---------------------------------------------------------------------------
// Branches, merge, remoto e árvores de trabalho
// ---------------------------------------------------------------------------

const short = (id: string | null) => id ?? "0000000";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const commitOf = (state: RepoState, id: string | null): Commit | null => (id ? state.commits.find((c) => c.id === id) ?? null : null);
const snapshotOf = (state: RepoState, id: string | null): Snapshot => commitOf(state, id)?.snapshot ?? {};

/** Muda a árvore atual para o conteúdo de um commit, mantendo os arquivos não rastreados. */
function checkoutSnapshot(state: RepoState, snapshot: Snapshot): Pick<RepoState, "workingDir" | "index"> {
  const untracked = Object.fromEntries(Object.entries(state.workingDir).filter(([path]) => !(path in state.index)));
  return { workingDir: { ...snapshot, ...untracked }, index: { ...snapshot } };
}

/** Alterações em arquivos rastreados (preparadas ou não) que um merge poderia sobrescrever. */
function hasTrackedChanges(state: RepoState): boolean {
  const { staged, modified } = computeStatus(state);
  return staged.length > 0 || modified.length > 0;
}

function gitBranchDelete(state: RepoState, args: string[]): RunResult {
  const force = args[0] === "-D";
  const name = args[1];
  if (args.length !== 2 || !name) return fail(state, [err("usage: git branch -d <branch>"), explain("Exemplo: git branch -d feature/login")]);
  if (!(name in state.branches)) return fail(state, [err(`error: branch '${name}' not found`), explain("Use git branch para ver as branches que existem.")]);
  const busyAt = checkedOutAt(state)[name];
  if (busyAt) {
    return fail(state, [
      err(`error: cannot delete branch '${name}' used by worktree at '~/${busyAt}'`),
      explain("Não dá para apagar a branch em que você está (ou que está aberta em outra pasta). Mude de branch antes."),
    ]);
  }
  const tip = state.branches[name];
  const headTip = state.branches[state.head] ?? null;
  if (!force && tip && !ancestors(state.commits, headTip).has(tip)) {
    return fail(state, [
      err(`error: the branch '${name}' is not fully merged`),
      explain(`Os commits de ${name} ainda não estão na branch atual. Faça o merge antes de apagar.`),
    ]);
  }
  const branches = { ...state.branches };
  delete branches[name];
  return ok(
    { ...state, branches, upstream: state.upstream.filter((b) => b !== name) },
    [out(`Deleted branch ${name} (was ${short(tip)}).`)],
    [{ type: "branchDelete", name }],
  );
}

// --- merge -----------------------------------------------------------------

function mergeBase(state: RepoState, a: string, b: string): string | null {
  const known = ancestors(state.commits, b);
  const queue = [a];
  const seen = new Set<string>();
  while (queue.length) {
    const next = queue.shift()!;
    if (seen.has(next)) continue;
    seen.add(next);
    if (known.has(next)) return next;
    const commit = commitOf(state, next);
    if (commit?.parentId) queue.push(commit.parentId);
    if (commit?.mergeParentId) queue.push(commit.mergeParentId);
  }
  return null;
}

/** Junta duas versões a partir de um ancestral comum; devolve os arquivos em conflito, se houver. */
function threeWay(base: Snapshot, ours: Snapshot, theirs: Snapshot): { snapshot: Snapshot; conflicts: string[] } {
  const snapshot: Snapshot = {};
  const conflicts: string[] = [];
  const paths = new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)]);
  for (const path of [...paths].sort()) {
    const [b, o, t] = [base[path], ours[path], theirs[path]];
    let value: string | undefined;
    if (o === t) value = o;
    else if (o === b) value = t;
    else if (t === b) value = o;
    else conflicts.push(path);
    if (value !== undefined) snapshot[path] = value;
  }
  return { snapshot, conflicts };
}

interface MergeOutcome extends RunResult {
  kind: MergeKind;
  id?: string;
}

/** Traz o commit `targetId` para a branch atual (fast-forward ou commit de merge). */
function mergeInto(state: RepoState, targetId: string, label: string, options: { noFf?: boolean; message?: string } = {}): MergeOutcome {
  const headId = state.branches[state.head] ?? null;
  const upToDate = (): MergeOutcome => ({ ...ok(state, [out("Already up to date.")]), kind: "up-to-date" });
  if (headId && (headId === targetId || ancestors(state.commits, headId).has(targetId))) return upToDate();

  if (hasTrackedChanges(state)) {
    return {
      ...fail(state, [
        err("error: Your local changes would be overwritten by merge."),
        explain("Faça commit (ou descarte) suas mudanças antes de juntar branches."),
      ]),
      kind: "up-to-date",
    };
  }

  const canFastForward = !headId || ancestors(state.commits, targetId).has(headId);
  if (canFastForward && !options.noFf) {
    const next: RepoState = {
      ...state,
      branches: { ...state.branches, [state.head]: targetId },
      ...checkoutSnapshot(state, snapshotOf(state, targetId)),
    };
    return {
      ...ok(next, [out(`Updating ${short(headId)}..${targetId}`), out("Fast-forward")], [{ type: "merge", into: state.head, from: label, kind: "fast-forward", id: targetId }]),
      kind: "fast-forward",
      id: targetId,
    };
  }

  const base = headId ? mergeBase(state, headId, targetId) : null;
  const { snapshot, conflicts } = threeWay(snapshotOf(state, base), snapshotOf(state, headId), snapshotOf(state, targetId));
  if (conflicts.length) {
    return {
      ...fail(state, [
        ...conflicts.flatMap((path) => [err(`Auto-merging ${path}`), err(`CONFLICT (content): Merge conflict in ${path}`)]),
        err("Automatic merge failed; fix conflicts and then commit the result."),
        explain("Os dois lados mudaram o mesmo arquivo. Este simulador não resolve conflitos: o merge foi desfeito e nada mudou."),
      ]),
      kind: "merge",
    };
  }
  const message = options.message ?? `Merge branch '${label}'`;
  const id = commitId(`${headId}+${targetId}`, message, snapshot);
  const commit: Commit = { id, message, snapshot, parentId: headId, mergeParentId: targetId, branch: state.head };
  const next: RepoState = {
    ...state,
    commits: [...state.commits, commit],
    branches: { ...state.branches, [state.head]: id },
    ...checkoutSnapshot(state, snapshot),
  };
  return {
    ...ok(next, [out("Merge made by the 'ort' strategy.")], [{ type: "merge", into: state.head, from: label, kind: "merge", id }]),
    kind: "merge",
    id,
  };
}

function gitMerge(state: RepoState, args: string[]): RunResult {
  const noFf = args.includes("--no-ff");
  const mIndex = args.indexOf("-m");
  const message = mIndex >= 0 ? args[mIndex + 1] : undefined;
  const positional = args.filter((a, i) => a !== "--no-ff" && a !== "-m" && !(mIndex >= 0 && i === mIndex + 1));
  const [name] = positional;
  if (!name || positional.length !== 1 || (mIndex >= 0 && !message)) {
    return fail(state, [err("usage: git merge [--no-ff] [-m <mensagem>] <branch>"), explain("Exemplo: git merge feature/login (você precisa estar na branch que vai receber os commits).")]);
  }
  if (!(name in state.branches)) {
    return fail(state, [err(`merge: ${name} - not something we can merge`), explain("Essa branch não existe. Use git branch para ver as que existem.")]);
  }
  if (name === state.head) return fail(state, [err("error: cannot merge a branch into itself"), explain("Mude para a branch que vai receber os commits (git switch) e faça o merge da outra.")]);
  const targetId = state.branches[name];
  if (!targetId) return fail(state, [err(`merge: ${name} - not something we can merge`), explain("Essa branch ainda não tem commits.")]);
  const result = mergeInto(state, targetId, name, { noFf, message });
  return { state: result.state, lines: result.lines, effects: result.effects, error: result.error };
}

// --- remoto ----------------------------------------------------------------

const VALID_URL = /^(https?:\/\/|git@)\S+$/;

function gitClone(state: RepoState, args: string[]): RunResult {
  const [url] = args;
  if (args.length !== 1 || !url) return fail(state, [err("usage: git clone <url>"), explain("Exemplo: git clone https://github.com/ramo/projeto.git")]);
  if (state.initialized) {
    return fail(state, [
      err("fatal: destination path '.' already exists and is not an empty directory."),
      explain("Aqui já existe um repositório. O clone copia um projeto remoto para uma pasta vazia."),
    ]);
  }
  const remote = state.hosted[url];
  if (!remote) {
    return fail(state, [
      err(`fatal: repository '${url}' not found`),
      explain("Não existe repositório nessa URL. Confira o endereço que a tarefa indica."),
    ]);
  }
  const head = "main" in remote.branches ? "main" : (Object.keys(remote.branches)[0] ?? "main");
  const tip = remote.branches[head] ?? null;
  const known = ancestors(remote.commits, tip);
  const commits = remote.commits.filter((c) => known.has(c.id)).map((c) => ({ ...c }));
  const snapshot = commits.find((c) => c.id === tip)?.snapshot ?? {};
  return ok(
    {
      ...state,
      initialized: true,
      commits,
      branches: { [head]: tip },
      head,
      workingDir: { ...snapshot },
      index: { ...snapshot },
      origin: url,
      tracking: { ...remote.branches },
      upstream: [head],
    },
    [out("Cloning into 'projeto'..."), out(`remote: Enumerating objects: ${commits.length}, done.`), out("done.")],
    [{ type: "clone", url, ids: commits.map((c) => c.id) }],
  );
}

function gitRemote(state: RepoState, args: string[]): RunResult {
  const [sub, name, url] = args;
  if (args.length === 0) return ok(state, state.origin ? [out("origin")] : []);
  if (sub === "-v" && args.length === 1) {
    return ok(state, state.origin ? [out(`origin\t${state.origin} (fetch)`), out(`origin\t${state.origin} (push)`)] : []);
  }
  if (sub !== "add" || args.length !== 3 || !name || !url) {
    return fail(state, [err("usage: git remote [-v] | git remote add origin <url>"), explain("Exemplo: git remote add origin https://github.com/ramo/projeto.git")]);
  }
  if (name !== "origin") return fail(state, [err(`error: unsupported remote name '${name}'`), explain("Neste simulador o remoto se chama origin.")]);
  if (state.origin) return fail(state, [err("error: remote origin already exists."), explain("Este projeto já tem um remoto. Veja qual com git remote -v.")]);
  if (!VALID_URL.test(url)) {
    return fail(state, [err(`fatal: invalid remote URL '${url}'`), explain("Use uma URL como https://github.com/usuario/projeto.git")]);
  }
  const hosted = state.hosted[url] ? state.hosted : { ...state.hosted, [url]: { url, commits: [], branches: {} } };
  return ok({ ...state, origin: url, hosted, tracking: {} }, [], [{ type: "remoteAdd", name, url }]);
}

function gitPush(state: RepoState, args: string[]): RunResult {
  const rest = args.filter((a) => a !== "-u" && a !== "--set-upstream");
  const setUpstream = rest.length !== args.length;
  if (!state.origin) {
    return fail(state, [err("fatal: No configured push destination."), explain("O projeto ainda não tem remoto. Conecte-o com git remote add origin <url>.")]);
  }
  let branch = state.head;
  if (rest.length === 0) {
    if (!state.upstream.includes(state.head)) {
      return fail(state, [
        err(`fatal: The current branch ${state.head} has no upstream branch.`),
        explain(`Na primeira vez, use git push -u origin ${state.head}: ele envia e guarda o vínculo com o remoto.`),
      ]);
    }
  } else {
    const [remoteName, name] = rest;
    if (remoteName !== "origin" || rest.length > 2) {
      return fail(state, [err(`fatal: '${remoteName}' does not appear to be a git repository`), explain("Neste simulador o remoto se chama origin: git push origin <branch>.")]);
    }
    if (name) branch = name;
  }
  const localTip = state.branches[branch];
  if (!localTip) {
    return fail(state, [err(`error: src refspec ${branch} does not match any`), explain("Essa branch não existe ou ainda não tem commits. Faça um commit antes de enviar.")]);
  }
  const remote = state.hosted[state.origin];
  const remoteTip = remote.branches[branch] ?? null;
  const upstream = setUpstream && !state.upstream.includes(branch) ? [...state.upstream, branch] : state.upstream;
  const linked = setUpstream ? [out(`branch '${branch}' set up to track 'origin/${branch}'.`)] : [];
  if (remoteTip === localTip) {
    return ok({ ...state, upstream, tracking: { ...state.tracking, [branch]: localTip } }, [out("Everything up-to-date"), ...linked]);
  }
  const local = ancestors(state.commits, localTip);
  if (remoteTip && !local.has(remoteTip)) {
    return fail(state, [
      err(` ! [rejected]        ${branch} -> ${branch} (fetch first)`),
      err(`error: failed to push some refs to '${state.origin}'`),
      explain("O remoto tem commits que você ainda não tem. Traga-os com git pull e tente enviar de novo."),
    ]);
  }
  const onRemote = new Set(remote.commits.map((c) => c.id));
  const toSend = state.commits.filter((c) => local.has(c.id) && !onRemote.has(c.id));
  const hosted = {
    ...state.hosted,
    [state.origin]: { ...remote, commits: [...remote.commits, ...toSend.map((c) => ({ ...c }))], branches: { ...remote.branches, [branch]: localTip } },
  };
  return ok(
    { ...state, hosted, upstream, tracking: { ...state.tracking, [branch]: localTip } },
    [
      out(`To ${state.origin}`),
      out(remoteTip ? `   ${remoteTip}..${localTip}  ${branch} -> ${branch}` : ` * [new branch]      ${branch} -> ${branch}`),
      ...linked,
    ],
    [{ type: "push", branch, from: remoteTip, to: localTip, ids: toSend.map((c) => c.id) }],
  );
}

function gitPull(state: RepoState, args: string[]): RunResult {
  if (!state.origin) {
    return fail(state, [err("fatal: No remote repository specified."), explain("O projeto não tem remoto. Use git clone ou git remote add origin <url>.")]);
  }
  let branch = state.head;
  if (args.length === 0) {
    if (!state.upstream.includes(state.head)) {
      return fail(state, [
        err("There is no tracking information for the current branch."),
        explain(`Use git pull origin ${state.head} ou, antes, git push -u origin ${state.head} para vincular a branch ao remoto.`),
      ]);
    }
  } else {
    const [remoteName, name] = args;
    if (remoteName !== "origin" || args.length > 2) {
      return fail(state, [err(`fatal: '${remoteName}' does not appear to be a git repository`), explain("Neste simulador o remoto se chama origin: git pull origin <branch>.")]);
    }
    if (name) branch = name;
  }
  const remote = state.hosted[state.origin];
  const remoteTip = remote.branches[branch] ?? null;
  if (!remoteTip) {
    return fail(state, [err(`fatal: couldn't find remote ref ${branch}`), explain("Essa branch ainda não existe no remoto.")]);
  }
  const have = new Set(state.commits.map((c) => c.id));
  const reachable = ancestors(remote.commits, remoteTip);
  const incoming = remote.commits.filter((c) => reachable.has(c.id) && !have.has(c.id)).map((c) => ({ ...c }));
  const fetched: RepoState = { ...state, commits: [...state.commits, ...incoming], tracking: { ...state.tracking, [branch]: remoteTip } };
  const result = mergeInto(fetched, remoteTip, `${branch}' of '${state.origin}`, { message: `Merge branch '${branch}' of ${state.origin}` });
  if (result.error) return { state, lines: result.lines, effects: [], error: true };
  const lines = [out(`From ${state.origin}`), out(` * branch            ${branch} -> FETCH_HEAD`), ...result.lines];
  return ok(result.state, lines, [{ type: "pull", branch, kind: result.kind, ids: incoming.map((c) => c.id), id: result.id }]);
}

// --- árvores de trabalho ---------------------------------------------------

/** "../projeto-hotfix", "./projeto-hotfix" e "projeto-hotfix" apontam para a mesma pasta. */
function treeKey(path: string): string | null {
  const parts = path.split("/").filter((part) => part && part !== "." && part !== ".." && part !== "~");
  return parts.at(-1) ?? null;
}

function currentTree(state: RepoState): Worktree {
  return { path: state.cwd, branch: state.head, workingDir: state.workingDir, index: state.index };
}

function cd(state: RepoState, args: string[]): RunResult {
  const [target] = args;
  if (!target || args.length !== 1) return fail(state, [err("cd: informe uma pasta"), explain("Exemplo: cd ../projeto-hotfix. Use git worktree list para ver as pastas.")]);
  const key = treeKey(target);
  if (key === state.cwd) return ok(state, []);
  const destination = key ? state.worktrees.find((tree) => tree.path === key) : undefined;
  if (!key || !destination) {
    return fail(state, [err(`cd: ${target}: No such file or directory`), explain("Só existem as pastas criadas com git worktree add. Use git worktree list para ver quais.")]);
  }
  return ok(
    {
      ...state,
      cwd: key,
      head: destination.branch,
      workingDir: destination.workingDir,
      index: destination.index,
      worktrees: state.worktrees.map((tree) => (tree.path === key ? currentTree(state) : tree)),
    },
    [],
    [{ type: "cd", from: state.cwd, to: key }],
  );
}

function gitWorktree(state: RepoState, args: string[]): RunResult {
  const [sub, ...rest] = args;
  if (sub === "list" && rest.length === 0) return worktreeList(state);
  if (sub === "add") return worktreeAdd(state, rest);
  if (sub === "remove") return worktreeRemove(state, rest);
  return fail(state, [
    err("usage: git worktree add [-b <nova>] <pasta> [<branch>] | list | remove <pasta>"),
    explain("Exemplo: git worktree add ../projeto-hotfix -b hotfix"),
  ]);
}

function worktreeList(state: RepoState): RunResult {
  const trees = [currentTree(state), ...state.worktrees].sort((a, b) => (a.path === MAIN_TREE ? -1 : b.path === MAIN_TREE ? 1 : 0));
  const width = Math.max(...trees.map((tree) => tree.path.length)) + 3;
  return ok(state, trees.map((tree) => out(`${`~/${tree.path}`.padEnd(width)}  ${short(state.branches[tree.branch] ?? null)} [${tree.branch}]`)));
}

function worktreeAdd(state: RepoState, args: string[]): RunResult {
  const bIndex = args.indexOf("-b");
  const newBranch = bIndex >= 0 ? args[bIndex + 1] : undefined;
  const positional = args.filter((_, i) => i !== bIndex && !(bIndex >= 0 && i === bIndex + 1));
  const [path, startPoint] = positional;
  const key = path ? treeKey(path) : null;
  if (!key || positional.length > 2 || (bIndex >= 0 && !newBranch)) {
    return fail(state, [err("usage: git worktree add [-b <nova>] <pasta> [<branch>]"), explain("Exemplo: git worktree add ../projeto-hotfix -b hotfix")]);
  }
  const headTip = state.branches[state.head] ?? null;
  if (!headTip) return fail(state, [err("fatal: invalid reference: HEAD"), explain("Faça o primeiro commit antes de abrir outra árvore de trabalho.")]);
  if (key === state.cwd || key === MAIN_TREE || state.worktrees.some((tree) => tree.path === key)) {
    return fail(state, [err(`fatal: '${path}' already exists`), explain("Já existe uma árvore de trabalho com esse nome. Escolha outra pasta.")]);
  }

  let branch = newBranch ?? startPoint ?? key;
  const create = newBranch ? true : !(branch in state.branches);
  if (create && branch in state.branches) {
    return fail(state, [err(`fatal: a branch named '${branch}' already exists`), explain("Escolha outro nome ou abra a branch existente: git worktree add <pasta> <branch>.")]);
  }
  let tip = headTip;
  if (create && newBranch && startPoint) {
    if (!(startPoint in state.branches) || !state.branches[startPoint]) return fail(state, [err(`fatal: invalid reference: ${startPoint}`), explain("Essa branch não existe.")]);
    tip = state.branches[startPoint]!;
  } else if (!create) {
    const busyAt = checkedOutAt(state)[branch];
    if (busyAt) {
      return fail(state, [
        err(`fatal: '${branch}' is already checked out at '~/${busyAt}'`),
        explain("Uma branch só pode estar aberta em uma árvore de trabalho por vez. Crie uma nova com -b ou escolha outra."),
      ]);
    }
    tip = state.branches[branch] ?? headTip;
  }
  branch = branch.trim();
  const snapshot = snapshotOf(state, tip);
  const tree: Worktree = { path: key, branch, workingDir: { ...snapshot }, index: { ...snapshot } };
  const effects: Effect[] = [
    ...(create ? [{ type: "branchCreate" as const, name: branch, commitId: tip }] : []),
    { type: "worktreeAdd", path: key, branch },
  ];
  return ok(
    {
      ...state,
      branches: create ? { ...state.branches, [branch]: tip } : state.branches,
      worktrees: [...state.worktrees, tree],
    },
    [
      out(`Preparing worktree (${create ? `new branch '${branch}'` : `checking out '${branch}'`})`),
      out(`HEAD is now at ${tip} ${commitOf(state, tip)?.message ?? ""}`.trimEnd()),
    ],
    effects,
  );
}

function worktreeRemove(state: RepoState, args: string[]): RunResult {
  const [path] = args;
  const key = path ? treeKey(path) : null;
  if (!key || args.length !== 1) return fail(state, [err("usage: git worktree remove <pasta>"), explain("Exemplo: git worktree remove ../projeto-hotfix")]);
  if (key === MAIN_TREE) return fail(state, [err(`fatal: '${path}' is a main working tree`), explain("A pasta original do projeto não pode ser removida.")]);
  if (key === state.cwd) return fail(state, [err(`fatal: cannot remove the current working tree '${path}'`), explain("Volte para outra pasta com cd antes de removê-la.")]);
  const tree = state.worktrees.find((item) => item.path === key);
  if (!tree) return fail(state, [err(`fatal: '${path}' is not a working tree`), explain("Use git worktree list para ver as pastas que existem.")]);
  const probe: RepoState = { ...state, workingDir: tree.workingDir, index: tree.index, head: tree.branch };
  const { staged, modified, untracked } = computeStatus(probe);
  if (staged.length || modified.length || untracked.length) {
    return fail(state, [
      err(`fatal: '${path}' contains modified or untracked files, use --force to delete it`),
      explain("Essa pasta tem mudanças que ainda não viraram commit. Faça o commit antes de removê-la."),
    ]);
  }
  return ok({ ...state, worktrees: state.worktrees.filter((item) => item.path !== key) }, [], [{ type: "worktreeRemove", path: key }]);
}

/** Monta um estado executando comandos a partir dos arquivos dados. Falha se algum comando der erro. */
export function replay(files: Snapshot, ...commands: string[]): RepoState {
  return replayFrom(emptyRepo(files), ...commands);
}

/** Como replay, mas partindo de um estado já pronto (ex.: com repositórios hospedados). */
export function replayFrom(initial: RepoState, ...commands: string[]): RepoState {
  let state = initial;
  for (const command of commands) {
    const result = run(state, command);
    if (result.error) throw new Error(`Estado inválido: "${command}" falhou`);
    state = result.state;
  }
  return state;
}

// Reexporta utilidades úteis para a interface.
export { computeStatus, headSnapshot };
