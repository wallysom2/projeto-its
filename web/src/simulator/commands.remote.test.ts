import { describe, expect, it } from "vitest";
import { replay, replayFrom, run, type RunResult } from "./commands";
import { emptyRepo, hostRepo, type RepoState } from "./repo";

const URL = "https://github.com/ramo/projeto.git";
const base = replay({ "README.md": "# Projeto" }, "git init", "git add .", 'git commit -m "Primeira versão"');

function go(state: RepoState, ...commands: string[]): RunResult {
  let result: RunResult = { state, lines: [], effects: [], error: false };
  for (const command of commands) {
    result = run(result.state, command);
    if (result.error) throw new Error(`"${command}" falhou: ${result.lines.map((l) => l.text).join(" | ")}`);
  }
  return result;
}
const text = (r: RunResult) => r.lines.map((l) => l.text).join("\n");

describe("merge", () => {
  const withFeature = replayFrom(base, "git switch -c feature/login", "touch login.md", "git add login.md", 'git commit -m "Login"', "git switch main");

  it("fast-forward quando main não andou", () => {
    const r = go(withFeature, "git merge feature/login");
    expect(r.effects).toEqual([expect.objectContaining({ type: "merge", kind: "fast-forward" })]);
    expect(r.state.branches.main).toBe(r.state.branches["feature/login"]);
    expect(Object.keys(r.state.workingDir).sort()).toEqual(["README.md", "login.md"]);
    expect(text(r)).toContain("Fast-forward");
  });

  it("--no-ff cria um commit de merge com dois pais", () => {
    const r = go(withFeature, "git merge --no-ff feature/login");
    const merge = r.state.commits.at(-1)!;
    expect(merge.mergeParentId).toBe(withFeature.branches["feature/login"]);
    expect(merge.parentId).toBe(withFeature.branches.main);
    expect(merge.message).toBe("Merge branch 'feature/login'");
    expect(r.state.branches.main).toBe(merge.id);
    expect(go(r.state, "git log --oneline").lines).toHaveLength(3);
    expect(text(go(r.state, "git log"))).toContain("Merge:");
  });

  it("merge de três vias quando as duas branches andaram em arquivos diferentes", () => {
    const diverged = replayFrom(withFeature, "touch notas.md", "git add notas.md", 'git commit -m "Notas"');
    const r = go(diverged, "git merge feature/login");
    expect(r.effects[0]).toMatchObject({ type: "merge", kind: "merge" });
    expect(Object.keys(r.state.workingDir).sort()).toEqual(["README.md", "login.md", "notas.md"]);
  });

  it("conflito: o mesmo arquivo mudou nos dois lados e nada muda", () => {
    const a = replayFrom(base, "git switch -c outra", "edit README.md", "git add README.md", 'git commit -m "A"', "git switch main", "edit README.md", "edit README.md", "git add README.md", 'git commit -m "B"');
    const r = run(a, "git merge outra");
    expect(r.error).toBe(true);
    expect(r.state).toBe(a);
    expect(text(r)).toContain("CONFLICT");
  });

  it("já atualizado", () => {
    const r = go(withFeature, "git merge feature/login", "git merge feature/login");
    expect(text(r)).toContain("Already up to date.");
  });

  it("recusa merge com mudanças preparadas e com branch inexistente", () => {
    expect(run(replayFrom(withFeature, "edit README.md", "git add README.md"), "git merge feature/login").error).toBe(true);
    expect(run(withFeature, "git merge nada").error).toBe(true);
    expect(run(withFeature, "git merge main").error).toBe(true);
  });

  it("git branch -d só apaga o que já foi integrado", () => {
    expect(run(withFeature, "git branch -d feature/login").error).toBe(true);
    const merged = go(withFeature, "git merge feature/login", "git branch -d feature/login");
    expect(merged.state.branches).toEqual({ main: withFeature.branches["feature/login"] });
    expect(run(withFeature, "git branch -d main").error).toBe(true);
  });
});

describe("remoto", () => {
  const server = hostRepo(URL, base);

  it("git clone copia histórico e arquivos e vincula o origin", () => {
    const r = go({ ...emptyRepo(), hosted: { [URL]: server } }, `git clone ${URL}`);
    expect(r.state.initialized).toBe(true);
    expect(r.state.commits).toHaveLength(1);
    expect(r.state.workingDir).toEqual({ "README.md": "# Projeto" });
    expect(r.state.origin).toBe(URL);
    expect(go(r.state, "git remote -v").lines.map((l) => l.text)).toEqual([`origin\t${URL} (fetch)`, `origin\t${URL} (push)`]);
    expect(text(go(r.state, "git status"))).toContain("up to date with 'origin/main'");
    expect(run({ ...emptyRepo() }, "git clone https://github.com/x/y.git").error).toBe(true);
    expect(run(r.state, `git clone ${URL}`).error).toBe(true);
  });

  it("git remote add + push -u publica o histórico", () => {
    const start = { ...base, hosted: {} };
    const r = go(start, `git remote add origin ${URL}`, "git push -u origin main");
    expect(r.state.hosted[URL].branches.main).toBe(base.branches.main);
    expect(r.state.hosted[URL].commits).toHaveLength(1);
    expect(r.effects[0]).toMatchObject({ type: "push", branch: "main", from: null });
    expect(text(r)).toContain("[new branch]");
    expect(go(r.state, "git push").lines[0].text).toBe("Everything up-to-date");
    expect(run(start, "git push").error).toBe(true);
    expect(run(go(start, `git remote add origin ${URL}`).state, "git push").error).toBe(true); // sem upstream
    expect(run(start, "git remote add origin ftp:x").error).toBe(true);
  });

  it("status mostra quantos commits faltam enviar", () => {
    const linked = go({ ...base, hosted: {} }, `git remote add origin ${URL}`, "git push -u origin main").state;
    const ahead = go(linked, "touch a.md", "git add a.md", 'git commit -m "A"');
    expect(text(go(ahead.state, "git status"))).toContain("ahead of 'origin/main' by 1 commit");
    expect(text(go(ahead.state, "git log --oneline"))).toContain("origin/main");
  });

  it("push rejeitado quando o remoto tem commits novos; pull resolve", () => {
    const linked = go({ ...base, hosted: {} }, `git remote add origin ${URL}`, "git push -u origin main").state;
    // outra pessoa envia um commit
    const other = go(linked, "touch dela.md", "git add dela.md", 'git commit -m "Da colega"', "git push").state;
    const behind: RepoState = { ...linked, hosted: other.hosted };
    const mine = go(behind, "touch meu.md", "git add meu.md", 'git commit -m "Meu"');
    const rejected = run(mine.state, "git push");
    expect(rejected.error).toBe(true);
    expect(text(rejected)).toContain("rejected");
    const pulled = go(mine.state, "git pull");
    expect(pulled.effects[0]).toMatchObject({ type: "pull", kind: "merge" });
    expect(Object.keys(pulled.state.workingDir).sort()).toEqual(["README.md", "dela.md", "meu.md"]);
    const pushed = go(pulled.state, "git push");
    expect(pushed.effects[0]).toMatchObject({ type: "push" });
    expect(pushed.state.hosted[URL].branches.main).toBe(pulled.state.branches.main);
  });

  it("pull faz fast-forward quando só o remoto andou", () => {
    const linked = go({ ...base, hosted: {} }, `git remote add origin ${URL}`, "git push -u origin main").state;
    const other = go(linked, "touch dela.md", "git add dela.md", 'git commit -m "Da colega"', "git push").state;
    const r = go({ ...linked, hosted: other.hosted }, "git pull");
    expect(r.effects[0]).toMatchObject({ type: "pull", kind: "fast-forward" });
    expect(r.state.workingDir["dela.md"]).toBe("");
    expect(text(go(r.state, "git pull"))).toContain("Already up to date.");
  });
});

describe("árvores de trabalho", () => {
  it("add -b cria pasta e branch; cd troca de pasta; commits entram no histórico compartilhado", () => {
    const r = go(base, "git worktree add ../projeto-hotfix -b hotfix");
    expect(r.state.worktrees).toHaveLength(1);
    expect(r.state.branches.hotfix).toBe(base.branches.main);
    expect(text(go(r.state, "git worktree list"))).toContain("~/projeto-hotfix");
    expect(text(go(r.state, "git branch"))).toContain("+ hotfix");

    const inside = go(r.state, "cd ../projeto-hotfix", "touch fix.md", "git add fix.md", 'git commit -m "Corrige"');
    expect(inside.state.cwd).toBe("projeto-hotfix");
    expect(inside.state.head).toBe("hotfix");
    expect(inside.state.commits).toHaveLength(2);
    const back = go(inside.state, "cd ../projeto");
    expect(back.state.head).toBe("main");
    expect(back.state.workingDir).toEqual({ "README.md": "# Projeto" });
    expect(back.state.branches.hotfix).not.toBe(back.state.branches.main);
    expect(text(go(back.state, "git log --oneline --all"))).toContain("Corrige");
  });

  it("uma branch só pode estar aberta em uma pasta", () => {
    const r = go(base, "git worktree add ../projeto-hotfix -b hotfix");
    expect(text(run(r.state, "git switch hotfix"))).toContain("already checked out");
    expect(run(r.state, "git worktree add ../outra hotfix").error).toBe(true);
    expect(run(r.state, "git branch -d hotfix").error).toBe(true);
  });

  it("remove só pastas sem mudanças pendentes e que não são a atual nem a principal", () => {
    const r = go(base, "git worktree add ../projeto-hotfix -b hotfix");
    expect(run(r.state, "git worktree remove ../projeto").error).toBe(true);
    const dirty = go(r.state, "cd ../projeto-hotfix", "touch x.md", "cd ../projeto");
    expect(run(dirty.state, "git worktree remove ../projeto-hotfix").error).toBe(true);
    expect(run(go(r.state, "cd ../projeto-hotfix").state, "git worktree remove ../projeto-hotfix").error).toBe(true);
    const removed = go(r.state, "git worktree remove ../projeto-hotfix");
    expect(removed.state.worktrees).toHaveLength(0);
    expect(removed.state.branches.hotfix).toBeDefined();
  });

  it("cd para pasta inexistente falha", () => {
    expect(run(base, "cd ../nada").error).toBe(true);
    expect(run(base, "cd ..").error).toBe(true);
  });
});
