import { describe, expect, it } from "vitest";
import { CONCEPTS } from "@/domain/concepts";
import { run } from "@/simulator/commands";
import { evaluateTerminal } from "@/tutor/evaluate";
import { ACTIVITIES, activitiesFor } from "./activities";
import { CONCEPT_INTROS } from "./intros";
import type { CommandEntry, TerminalActivity } from "./types";

const COMMAND_CONCEPTS = new Set([
  "git-init-clone",
  "git-status",
  "git-add",
  "git-commit",
  "branch",
  "git-merge",
  "gitflow",
  "sincronizacao-remoto",
  "git-worktree",
]);
const terminal = ACTIVITIES.filter((a): a is TerminalActivity => a.kind === "terminal");

function play(activity: TerminalActivity, commands: readonly string[]) {
  let state = activity.initialState;
  const entries: CommandEntry[] = [];
  for (const input of commands) {
    const r = run(state, input);
    state = r.state;
    entries.push({ input, error: r.error });
  }
  return evaluateTerminal(activity, { state, commands: entries });
}

describe("conteúdo das atividades (spec 04)", () => {
  it("ids únicos", () => {
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
  });

  it("cada conceito tem de 3 a 6 atividades, uma explicação e a modalidade certa (D-018)", () => {
    for (const c of CONCEPTS.filter((c) => c.inMvp)) {
      const list = activitiesFor(c.id);
      expect(list.length, c.id).toBeGreaterThanOrEqual(2);
      expect(list.length, c.id).toBeLessThanOrEqual(6);
      expect(CONCEPT_INTROS[c.id], c.id).toBeTruthy();
      expect(CONCEPT_INTROS[c.id]!.split(/\s+/).length, c.id).toBeLessThanOrEqual(90);
      if (!COMMAND_CONCEPTS.has(c.id)) {
        for (const a of list) expect(a.kind, a.id).toBe("choice");
        continue;
      }
      // conceitos de comando: tarefas de terminal e exatamente uma previsão (-p1) de múltipla escolha
      const predictions = list.filter((a) => a.kind === "choice");
      expect(predictions.map((a) => a.id), c.id).toEqual([`${c.id}-p1`]);
      for (const a of list.filter((a) => a.kind === "terminal")) expect(a.id.endsWith("-p1"), a.id).toBe(false);
      expect(list.filter((a) => a.id === `${c.id}-fix`), c.id).toHaveLength(1);
      expect(list.length, c.id).toBeGreaterThanOrEqual(3);
    }
  });

  it("conceitos de comando começam pela tarefa, depois a previsão e o corrija o erro", () => {
    for (const id of COMMAND_CONCEPTS) {
      const list = activitiesFor(id as never);
      expect(list[0].kind, id).toBe("terminal");
      expect(list[1].id, id).toBe(`${id}-p1`);
      expect(list[2].id, id).toBe(`${id}-fix`);
    }
  });

  it("as previsões não têm a resposta certa sempre na mesma posição", () => {
    const correct = ACTIVITIES.filter((a) => a.kind === "choice" && a.id.endsWith("-p1")).map((a) => a.kind === "choice" && a.correctOptionId);
    expect(correct).toHaveLength(COMMAND_CONCEPTS.size);
    expect(new Set(correct).size).toBeGreaterThanOrEqual(3);
  });

  it("nenhuma atividade para conceitos fora do MVP", () => {
    for (const a of ACTIVITIES) expect(CONCEPTS.find((c) => c.id === a.conceptId)?.inMvp, a.id).toBe(true);
  });

  it("toda atividade tem exatamente 3 dicas não vazias", () => {
    for (const a of ACTIVITIES) {
      expect(a.hints, a.id).toHaveLength(3);
      for (const h of a.hints) expect(h.trim(), a.id).not.toBe("");
    }
  });

  it("múltipla escolha: 4 alternativas com feedback e uma correta válida", () => {
    for (const a of ACTIVITIES) {
      if (a.kind !== "choice") continue;
      expect(a.options, a.id).toHaveLength(4);
      expect(a.options.some((o) => o.id === a.correctOptionId), a.id).toBe(true);
      for (const o of a.options) expect(o.feedback.trim(), `${a.id}/${o.id}`).not.toBe("");
    }
  });

  it("múltipla escolha: a resposta certa não fica sempre na mesma posição", () => {
    const positions = new Set(
      ACTIVITIES.filter((a) => a.kind === "choice").map((a) => a.kind === "choice" && a.correctOptionId),
    );
    expect(positions.size).toBe(4);
  });

  it.each(terminal.map((a) => [a.id, a] as const))("%s: a solução resolve a tarefa", (_, activity) => {
    expect(play(activity, activity.solution).outcome).toBe("correct");
  });

  it.each(terminal.map((a) => [a.id, a] as const))("%s: o estado inicial não resolve a tarefa", (_, activity) => {
    expect(play(activity, []).outcome).not.toBe("correct");
  });

  it("parcial: git add sem commit na tarefa de commit seletivo", () => {
    const activity = terminal.find((a) => a.id === "git-commit-2")!;
    const result = play(activity, ["git add .", 'git commit -m "tudo"']);
    expect(result.outcome).toBe("partial");
    expect(result.checks.map((c) => c.passed)).toEqual([true, false]);
  });

  it("comandos com erro não contam como verificação de git status", () => {
    const activity = terminal.find((a) => a.id === "git-init-2")!;
    expect(play(activity, ["git status", "git init"]).outcome).toBe("partial");
  });

  it("clone: o estudante copia o projeto remoto e confere o histórico", () => {
    const activity = terminal.find((a) => a.id === "git-init-3")!;
    expect(play(activity, ["git clone https://github.com/ramo/projeto.git"]).outcome).toBe("partial");
    expect(play(activity, ["git init"]).outcome).toBe("error"); // criar um repositório vazio não é clonar
  });

  it("merge: fast-forward não cria commit de merge, três vias cria", () => {
    const ff = terminal.find((a) => a.id === "git-merge-1")!;
    expect(play(ff, ["git merge --no-ff feature/login", "git log --oneline"]).outcome).toBe("partial");
    const three = terminal.find((a) => a.id === "git-merge-2")!;
    expect(play(three, ["git merge feature/login"]).checks.map((c) => c.passed)).toEqual([true, true, true, false]);
  });

  it("push rejeitado: só o pull seguido do push resolve", () => {
    const activity = terminal.find((a) => a.id === "sincronizacao-remoto-3")!;
    expect(play(activity, ["git push"]).outcome).not.toBe("correct");
    expect(play(activity, ["git pull"]).outcome).toBe("partial");
  });

  it("corrija o erro: repetir o comando errado não resolve", () => {
    const get = (id: string) => terminal.find((a) => a.id === id)!;
    expect(play(get("git-init-clone-fix"), ["git clone https://github.com/ramo/projet.git"]).outcome).toBe("error");
    expect(play(get("git-merge-fix"), ["git merge main"]).outcome).toBe("error");
    expect(play(get("git-commit-fix"), ['git commit -m "Adiciona aviso"']).outcome).toBe("error");
    expect(play(get("sincronizacao-remoto-fix"), ["git push"]).outcome).toBe("error");
    expect(play(get("branch-fix"), ["git switch feature/login"]).outcome).toBe("error");
    expect(play(get("git-worktree-fix"), ["git switch hotfix"]).outcome).not.toBe("correct");
    expect(play(get("git-add-fix"), ["git add README.md"]).outcome).not.toBe("correct");
    expect(play(get("gitflow-fix"), ["git switch develop", "git merge --no-ff hotfix/erro-login"]).outcome).toBe("partial");
  });

  it("worktree: apagar a branch antes de remover a pasta falha e não conta", () => {
    const activity = terminal.find((a) => a.id === "git-worktree-3")!;
    expect(play(activity, ["git merge hotfix", "git branch -d hotfix"]).outcome).toBe("partial");
  });
});
