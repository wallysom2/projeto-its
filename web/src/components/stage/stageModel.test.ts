import { describe, expect, it } from "vitest";
import { replay, replayFrom, run } from "@/simulator/commands";
import { emptyRepo, hostRepo, type RepoState } from "@/simulator/repo";
import { diffRepo, failureFor, focusFor, planFor, stageStats, TERMINAL } from "./stageModel";

const files = { "index.html": "<h1>", "style.css": "h1{}" };
const play = (state: ReturnType<typeof emptyRepo>, cmd: string) => ({ before: state, result: run(state, cmd) });

describe("O que mudou (spec 06)", () => {
  it("git init", () => {
    const { before, result } = play(emptyRepo(files), "git init");
    expect(diffRepo(before, result.state)).toEqual([{ sign: "+", text: "repositório criado (.git)" }]);
  });

  it("git add, edição e staging atualizada", () => {
    const s0 = replay(files, "git init");
    expect(diffRepo(s0, run(s0, "git add index.html").state)).toEqual([{ sign: "+", text: "index.html na staging" }]);
    const s1 = replay(files, "git init", "git add index.html", "edit index.html");
    expect(diffRepo(s1, run(s1, "git add index.html").state)).toEqual([{ sign: "~", text: "index.html atualizado na staging" }]);
    expect(diffRepo(s0, run(s0, "edit style.css").state)).toEqual([{ sign: "~", text: "style.css modificado" }]);
    expect(diffRepo(s0, run(s0, "touch notas.txt").state)).toEqual([{ sign: "+", text: "notas.txt criado" }]);
    // depois de um commit, o arquivo editado entra numa staging vazia: é "+", não "atualizado"
    const s2 = replay(files, "git init", "git add .", 'git commit -m "a"', "edit index.html");
    expect(diffRepo(s2, run(s2, "git add index.html").state)).toEqual([{ sign: "+", text: "index.html na staging" }]);
  });

  it("git commit", () => {
    const s = replay(files, "git init", "git add .");
    const after = run(s, 'git commit -m "Primeira"').state;
    expect(diffRepo(s, after)).toEqual([
      { sign: "+", text: `commit ${after.commits[0].id} "Primeira"` },
      { sign: "~", text: "commits 0 → 1" },
    ]);
  });

  it("comandos de leitura não mudam nada", () => {
    const s = replay(files, "git init");
    expect(diffRepo(s, run(s, "git status").state)).toEqual([]);
  });
});

describe("chips de estado", () => {
  it("antes e depois do init, e árvore limpa", () => {
    expect(stageStats(emptyRepo(files))).toEqual({ initialized: false, files: 2, staged: 0, commits: 0, clean: false });
    expect(stageStats(replay(files, "git init", "git add index.html"))).toMatchObject({ staged: 1, clean: false });
    expect(stageStats(replay(files, "git init", "git add .", 'git commit -m "x"'))).toMatchObject({ staged: 0, commits: 1, clean: true });
  });
});

describe("plano de animação", () => {
  it("git add leva cada arquivo da área de trabalho para a staging", () => {
    const { before, result } = play(replay(files, "git init"), "git add .");
    const plan = planFor("git add .", result, before);
    expect(plan.flights).toEqual([
      { from: "work:index.html", to: "stage:index.html", kind: "move" },
      { from: "work:style.css", to: "stage:style.css", kind: "move" },
    ]);
    expect(plan.tags).toEqual([{ target: "col:stage", text: "2 preparados", tone: "ok" }]);
    const one = replay(files, "git init");
    expect(planFor("git add index.html", run(one, "git add index.html"), one).tags).toEqual([
      { target: "stage:index.html", text: "preparado", tone: "ok" },
    ]);
  });

  it("git commit vai da staging até o commit novo, uma bolinha por arquivo", () => {
    const { before, result } = play(replay(files, "git init", "git add index.html"), 'git commit -m "x"');
    const id = result.state.commits[0].id;
    const plan = planFor('git commit -m "x"', result, before);
    expect(plan.flights).toEqual([{ from: "col:stage", to: `repo:${id}`, kind: "move" }]);
    expect(plan.tags).toEqual([{ target: `repo:${id}`, text: "commit novo", tone: "ok" }]);
  });

  it("git status sonda cada arquivo a partir do terminal (vai e volta)", () => {
    const { before, result } = play(replay(files, "git init"), "git status");
    expect(planFor("git status", result, before).flights).toEqual([
      { from: TERMINAL, to: "work:index.html", kind: "probe" },
      { from: TERMINAL, to: "work:style.css", kind: "probe" },
    ]);
  });

  it("git log sonda os commits do mais novo ao mais antigo", () => {
    const s = replay(files, "git init", "git add .", 'git commit -m "a"', "edit index.html", "git add .", 'git commit -m "b"');
    const plan = planFor("git log", run(s, "git log"), s);
    expect(plan.flights.map((f) => f.to)).toEqual([`repo:${s.commits[1].id}`, `repo:${s.commits[0].id}`]);
  });

  it("init, touch e edit", () => {
    const s0 = emptyRepo(files);
    const init = planFor("git init", run(s0, "git init"), s0);
    expect(init.tags[0].text).toBe("repositório criado");
    expect(init.pulses).toEqual(["col:stage", "col:repo"]);
    const s1 = replay(files, "git init");
    expect(planFor("touch a.txt", run(s1, "touch a.txt"), s1)).toMatchObject({ pulses: ["work:a.txt"], tags: [{ text: "novo" }] });
    expect(planFor("edit style.css", run(s1, "edit style.css"), s1).tags[0].text).toBe("modificado");
  });

  it("falhas viram bolinha vermelha na área certa", () => {
    const cases: [string, ReturnType<typeof emptyRepo>, string, string][] = [
      ["git status", emptyRepo(files), "repo", "sem repositório"],
      ['git commit -m "x"', replay(files, "git init"), "repo", "nada preparado"],
      ["git commit", replay(files, "git init", "git add ."), "repo", "falta a mensagem"],
      ["git add nada.txt", replay(files, "git init"), "work", "arquivo não existe"],
      ["git add", replay(files, "git init"), "stage", "nada especificado"],
      ["git log", replay(files, "git init"), "repo", "sem commits"],
    ];
    for (const [cmd, state, area, label] of cases) {
      const result = run(state, cmd);
      expect(failureFor(result), cmd).toEqual({ area, label });
      const plan = planFor(cmd, result, state);
      expect(plan.failed).toBe(area);
      expect(plan.flights).toEqual([{ from: TERMINAL, to: `col:${area}`, kind: "fail" }]);
    }
  });

  it("erros fora do Git não animam", () => {
    const s = emptyRepo(files);
    const result = run(s, "npm install");
    expect(failureFor(result)).toBeNull();
    expect(planFor("npm install", result, s).flights).toEqual([]);
  });
});

describe("foco", () => {
  it("liga cada conceito à sua área", () => {
    expect(focusFor("staging-area")).toBe("stage");
    expect(focusFor("git-add")).toBe("stage");
    expect(focusFor("historico")).toBe("repo");
    expect(focusFor("diretorio-trabalho")).toBe("work");
    expect(focusFor("git-status")).toBeNull();
  });
});

describe("remoto, merge e árvores de trabalho", () => {
  const URL = "https://github.com/ramo/projeto.git";
  const base = replay({ "README.md": "# Projeto" }, "git init", "git add .", 'git commit -m "Primeira versão"');
  const linked = replayFrom({ ...base, hosted: {} }, `git remote add origin ${URL}`, "git push -u origin main");
  const step = (state: RepoState, cmd: string) => {
    const result = run(state, cmd);
    if (result.error) throw new Error(`${cmd} falhou`);
    return { before: state, result, plan: planFor(cmd, result, state), changes: diffRepo(state, result.state) };
  };

  it("git remote add conecta o origin; git push -u envia os commits e anima local → remoto", () => {
    const connected = step({ ...base, hosted: {} }, `git remote add origin ${URL}`);
    expect(connected.changes).toEqual([{ sign: "+", text: `remoto origin conectado a ${URL}` }]);
    expect(connected.plan.tags).toEqual([{ target: "col:remote", text: "origin conectado", tone: "ok" }]);

    const pushed = step(connected.result.state, "git push -u origin main");
    const id = base.branches.main!;
    expect(pushed.plan.flights).toEqual([{ from: `repo:${id}`, to: `remote:${id}`, kind: "move" }]);
    expect(pushed.plan.tags).toEqual([{ target: "col:remote", text: "origin/main atualizado", tone: "ok" }]);
    expect(pushed.changes).toContainEqual({ sign: "+", text: `commit ${id} enviado ao origin` });
    expect(pushed.changes).toContainEqual({ sign: "~", text: `origin/main atualizado para ${id}` });
  });

  it("git clone traz os commits do remoto para o repositório local", () => {
    const start = { ...emptyRepo(), hosted: { [URL]: hostRepo(URL, base) } };
    const { plan, changes, result } = step(start, `git clone ${URL}`);
    const id = base.branches.main!;
    expect(plan.flights).toEqual([{ from: `remote:${id}`, to: `repo:${id}`, kind: "move" }]);
    expect(changes[0]).toEqual({ sign: "+", text: `repositório clonado de ${URL}` });
    expect(changes).toContainEqual({ sign: "+", text: `commit ${id} "Primeira versão"` });
    expect(result.state.origin).toBe(URL);
  });

  it("git pull traz commits novos (remote → repo): fast-forward e merge", () => {
    const colleague = replayFrom(linked, "touch dela.md", "git add dela.md", 'git commit -m "Da colega"', "git push");
    const behind: RepoState = { ...linked, hosted: colleague.hosted };
    const ff = step(behind, "git pull");
    const incoming = colleague.branches.main!;
    expect(ff.plan.flights).toEqual([{ from: `remote:${incoming}`, to: `repo:${incoming}`, kind: "move" }]);
    expect(ff.plan.tags).toEqual([{ target: "col:repo", text: "main avançou", tone: "ok" }]);
    expect(ff.changes).toContainEqual({ sign: "~", text: `main avançou para ${incoming} (fast-forward)` });

    const mine = replayFrom(behind, "touch meu.md", "git add meu.md", 'git commit -m "Meu"');
    const merged = step(mine, "git pull");
    const mergeId = merged.result.state.branches.main!;
    expect(merged.plan.tags).toEqual([{ target: `repo:${mergeId}`, text: "commit de merge", tone: "ok" }]);
    expect(merged.changes.some((c) => c.text.startsWith(`main recebeu o merge`))).toBe(true);
  });

  it("git merge: fast-forward move o ponteiro; --no-ff cria o commit de merge", () => {
    const feature = replayFrom(base, "git switch -c feature/login", "touch login.md", "git add login.md", 'git commit -m "Login"', "git switch main");
    const tip = feature.branches["feature/login"]!;
    const ff = step(feature, "git merge feature/login");
    expect(ff.plan.tags).toEqual([{ target: "col:repo", text: "main avançou", tone: "ok" }]);
    expect(ff.changes).toContainEqual({ sign: "~", text: `main avançou para ${tip} (fast-forward)` });
    const three = step(feature, "git merge --no-ff feature/login");
    const id = three.result.state.branches.main!;
    expect(three.plan.tags).toEqual([{ target: `repo:${id}`, text: "commit de merge", tone: "ok" }]);
    expect(three.changes).toContainEqual({ sign: "~", text: `main recebeu o merge: o commit ${id} junta ${base.branches.main} e ${tip}` });
  });

  it("git branch -d mostra a branch saindo", () => {
    const merged = replayFrom(base, "git switch -c x", "git switch main");
    const { plan, changes } = step(merged, "git branch -d x");
    expect(changes).toEqual([{ sign: "-", text: "branch x apagada" }]);
    expect(plan.tags).toEqual([{ target: "col:repo", text: "x apagada", tone: "ok" }]);
  });

  it("worktree add cria a pasta, cd troca de pasta e remove a tira", () => {
    const added = step(base, "git worktree add ../projeto-hotfix -b hotfix");
    expect(added.changes).toContainEqual({ sign: "+", text: "pasta projeto-hotfix criada na branch hotfix" });
    expect(added.plan.tags).toContainEqual({ target: "tree:projeto-hotfix", text: "pasta nova", tone: "ok" });
    expect(added.plan.pulses).toContain("tree:projeto-hotfix");

    const moved = step(added.result.state, "cd ../projeto-hotfix");
    expect(moved.changes).toEqual([{ sign: "~", text: "pasta atual: projeto → projeto-hotfix (branch hotfix)" }]);
    expect(moved.plan.tags).toEqual([{ target: "tree:projeto-hotfix", text: "você está aqui", tone: "ok" }]);

    const back = step(moved.result.state, "cd ../projeto");
    const removed = step(back.result.state, "git worktree remove ../projeto-hotfix");
    expect(removed.changes).toEqual([{ sign: "-", text: "pasta projeto-hotfix removida" }]);

    const list = step(added.result.state, "git worktree list");
    expect(list.plan.flights.map((f) => f.to)).toEqual(["tree:projeto", "tree:projeto-hotfix"]);
  });

  it("falhas do remoto, do merge e das pastas viram X na área certa", () => {
    const colleague = replayFrom(linked, "touch dela.md", "git add dela.md", 'git commit -m "Da colega"', "git push");
    const mine = replayFrom({ ...linked, hosted: colleague.hosted }, "touch meu.md", "git add meu.md", 'git commit -m "Meu"');
    const conflict = replayFrom(base, "git switch -c outra", "edit README.md", "git add README.md", 'git commit -m "A"', "git switch main", "edit README.md", "edit README.md", "git add README.md", 'git commit -m "B"');
    const withTree = replayFrom(base, "git worktree add ../projeto-hotfix -b hotfix");
    const cases: [string, RepoState, string, string][] = [
      ["git push", mine, "remote", "push rejeitado"],
      ["git push", base, "remote", "sem remoto"],
      ["git push", { ...linked, upstream: [] }, "remote", "sem vínculo com o remoto"],
      ["git clone https://x.com/y.git", emptyRepo(), "remote", "remoto não encontrado"],
      ["git merge outra", conflict, "repo", "conflito no merge"],
      ["git switch hotfix", withTree, "repo", "branch aberta em outra pasta"],
    ];
    for (const [cmd, state, area, label] of cases) {
      const result = run(state, cmd);
      expect(failureFor(result), cmd).toEqual({ area, label });
      expect(planFor(cmd, result, state).flights).toEqual([{ from: TERMINAL, to: `col:${area}`, kind: "fail" }]);
    }
  });
});
