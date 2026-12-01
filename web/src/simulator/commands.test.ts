import { describe, expect, it } from "vitest";
import { MAX_COMMAND_LENGTH, run, type RunResult, tokenize } from "./commands";
import { computeStatus, emptyRepo, type RepoState } from "./repo";

/** Executa uma sequência de comandos e devolve o último resultado. */
function runAll(state: RepoState, ...inputs: string[]): RunResult {
  let result: RunResult = { state, lines: [], effects: [], error: false };
  for (const input of inputs) result = run(result.state, input);
  return result;
}

const text = (r: RunResult) => r.lines.map((l) => l.text).join("\n");
const readme = () => emptyRepo({ "README.md": "# Projeto" });

describe("simulador de Git (spec 03)", () => {
  it("bloqueia comandos antes do git init, com explicação", () => {
    const r = run(readme(), "git status");
    expect(r.error).toBe(true);
    expect(text(r)).toContain("fatal: not a git repository");
    expect(r.lines.some((l) => l.kind === "explain" && l.text.includes("git init"))).toBe(true);
  });

  it("git init inicializa e é idempotente", () => {
    const first = run(readme(), "git init");
    expect(first.state.initialized).toBe(true);
    expect(first.effects).toEqual([{ type: "init" }]);
    const second = run(first.state, "git init");
    expect(second.error).toBe(false);
    expect(text(second)).toContain("Reinitialized");
  });

  it("fluxo completo: add, commit e árvore limpa", () => {
    const r = runAll(readme(), "git init", "git add README.md", 'git commit -m "primeiro commit"');
    expect(r.state.index).toEqual({ "README.md": "# Projeto" });
    expect(r.state.commits).toHaveLength(1);
    expect(r.state.commits[0].message).toBe("primeiro commit");
    expect(text(r)).toMatch(/\[main \(root-commit\) [0-9a-f]{7}\] primeiro commit/);
    expect(r.effects[0]).toMatchObject({ type: "commit" });
    expect(text(run(r.state, "git status"))).toContain("nothing to commit, working tree clean");
  });

  it("commit sem nada preparado pede git add", () => {
    const r = runAll(readme(), "git init", 'git commit -m "x"');
    expect(r.error).toBe(true);
    expect(r.state.commits).toHaveLength(0);
    expect(r.lines.find((l) => l.kind === "explain")?.text).toContain("git add");
  });

  it("commit sem mensagem falha", () => {
    expect(runAll(readme(), "git init", "git add .", "git commit").error).toBe(true);
    expect(runAll(readme(), "git init", "git add .", "git commit -m").error).toBe(true);
    expect(runAll(readme(), "git init", "git add .", 'git commit -m ""').error).toBe(true);
  });

  it("aceita mensagem sem aspas, com aspas simples e com espaços extras", () => {
    expect(runAll(readme(), "git init", "git add .", "git commit -m teste").state.commits[0].message).toBe("teste");
    expect(runAll(readme(), "git init", "git add .", "git commit -m 'a b'").state.commits[0].message).toBe("a b");
    expect(runAll(readme(), "  git   init  ").state.initialized).toBe(true);
  });

  it("arquivo modificado depois do add aparece nas duas seções do status", () => {
    const r = runAll(readme(), "git init", "git add README.md", "edit README.md", "git status");
    const out = text(r);
    expect(out).toContain("Changes to be committed:");
    expect(out).toContain("Changes not staged for commit:");
    expect(computeStatus(r.state)).toMatchObject({
      staged: [{ path: "README.md", change: "new file" }],
      modified: ["README.md"],
    });
  });

  it("git add de arquivo inexistente", () => {
    const r = runAll(readme(), "git init", "git add nada.txt");
    expect(r.error).toBe(true);
    expect(text(r)).toContain("fatal: pathspec 'nada.txt' did not match any files");
  });

  it("git add . adiciona apenas o que mudou", () => {
    const base = runAll(emptyRepo({ "a.txt": "a", "b.txt": "b" }), "git init", "git add a.txt");
    const r = run(base.state, "git add .");
    expect(r.effects).toEqual([{ type: "add", paths: ["b.txt"] }]);
    expect(Object.keys(r.state.index).sort()).toEqual(["a.txt", "b.txt"]);
  });

  it("status mostra arquivos não rastreados e modificados depois de um commit", () => {
    const r = runAll(readme(), "git init", "git add .", 'git commit -m "c1"', "edit README.md", "touch notas.txt", "git status");
    expect(computeStatus(r.state)).toEqual({ staged: [], modified: ["README.md"], untracked: ["notas.txt"] });
    expect(text(r)).toContain('no changes added to commit (use "git add")');
  });

  it("segundo commit registra arquivo modificado e não é root-commit", () => {
    const r = runAll(readme(), "git init", "git add .", 'git commit -m "c1"', "edit README.md", "git add .", 'git commit -m "c2"');
    expect(r.state.commits).toHaveLength(2);
    expect(text(r)).not.toContain("root-commit");
    expect(r.state.commits[0].id).not.toBe(r.state.commits[1].id);
  });

  it("git log lista do mais recente ao mais antigo", () => {
    const base = runAll(readme(), "git init", "git add .", 'git commit -m "c1"', "edit README.md", "git add .", 'git commit -m "c2"');
    const lines = run(base.state, "git log --oneline").lines.map((l) => l.text);
    expect(lines[0]).toMatch(/^[0-9a-f]{7} \(HEAD -> main\) c2$/);
    expect(lines[1]).toMatch(/^[0-9a-f]{7} c1$/);
    expect(text(run(base.state, "git log"))).toContain("commit ");
  });

  it("git log sem commits", () => {
    expect(runAll(readme(), "git init", "git log").error).toBe(true);
  });

  it("ids de commit são determinísticos", () => {
    const a = runAll(readme(), "git init", "git add .", 'git commit -m "c1"');
    const b = runAll(readme(), "git init", "git add .", 'git commit -m "c1"');
    expect(a.state.commits[0].id).toBe(b.state.commits[0].id);
  });

  it("comandos auxiliares: ls, touch, edit, clear, help", () => {
    const r = runAll(emptyRepo(), "touch b.txt", "touch a.txt", "ls");
    expect(r.lines.map((l) => l.text)).toEqual(["a.txt", "b.txt"]);
    expect(run(r.state, "edit c.txt").error).toBe(true);
    expect(run(r.state, "clear").effects).toEqual([{ type: "clear" }]);
    expect(text(run(r.state, "help"))).toContain("git commit");
  });

  it("touch em arquivo existente não altera o conteúdo", () => {
    const r = run(readme(), "touch README.md");
    expect(r.state.workingDir["README.md"]).toBe("# Projeto");
  });

  it("comandos Git fora do MVP e comandos desconhecidos", () => {
    const branch = runAll(readme(), "git init", "git add .", 'git commit -m "base"', "git branch nova");
    expect(branch.error).toBe(false);
    expect(branch.state.branches.nova).toBe(branch.state.branches.main);
    expect(branch.state.head).toBe("main");
    expect(text(run(branch.state, "git merge nova"))).toContain("será ensinado em outro conceito");
    expect(text(run(readme(), "git pull"))).toContain("será ensinado em outro conceito");
    expect(text(run(readme(), "git banana"))).toContain("is not a git command");
    expect(text(run(readme(), "npm install"))).toContain("command not found");
  });

  it("entrada vazia, longa demais e aspas não fechadas", () => {
    expect(run(readme(), "   ")).toMatchObject({ lines: [], error: false });
    expect(run(readme(), "x".repeat(MAX_COMMAND_LENGTH + 1)).error).toBe(true);
    expect(runAll(readme(), "git init", 'git commit -m "sem fim').error).toBe(true);
  });

  it("não muta o estado recebido", () => {
    const start = runAll(readme(), "git init").state;
    const snapshot = JSON.stringify(start);
    runAll(start, "git add .", 'git commit -m "c1"', "touch x", "edit README.md");
    expect(JSON.stringify(start)).toBe(snapshot);
  });

  it("tokenize respeita aspas", () => {
    expect(tokenize('git commit -m "a b"')).toEqual(["git", "commit", "-m", "a b"]);
    expect(tokenize("git commit -m ''")).toEqual(["git", "commit", "-m", ""]);
    expect(tokenize('"aberta')).toBeNull();
  });
});
