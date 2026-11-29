import { describe, expect, it } from "vitest";
import type { ChoiceActivity } from "@/content/types";
import { initialScores, updateUnlocked } from "@/domain/progress";
import { currentActivity, selectNext } from "@/tutor/session";
import { type Action, type AppState, initialAppState, reducer } from "./appState";
import { depthOf, GRAPH_LAYOUT, wrapLabel } from "./graphLayout";

const apply = (state: AppState, ...actions: Action[]) => actions.reduce(reducer, state);

/** Estado com a sessão posicionada no primeiro conceito de comando (git init). */
function atGitInit(): AppState {
  const base = initialAppState();
  const scores = { ...initialScores(), versionamento: 80, git: 80, "repositorio-git": 80, "repositorio-local": 80, "diretorio-trabalho": 80, "staging-area": 80, commit: 80, historico: 80 };
  const session = selectNext({ ...base.session, scores, unlocked: updateUnlocked(scores, new Set()), current: { ...base.session.current!, solved: true } });
  return apply({ ...base, session: { ...session, current: { ...session.current!, solved: true } } }, { type: "continue" });
}

describe("estado da tela", () => {
  it("começa com uma atividade de múltipla escolha e o terminal vazio", () => {
    const s = initialAppState();
    expect(currentActivity(s.session)?.kind).toBe("choice");
    expect(s.lines).toEqual([]);
  });

  it("múltipla escolha: verificar sem escolher não faz nada; acertar conclui e continua", () => {
    const s0 = initialAppState();
    expect(apply(s0, { type: "verify", now: 0 })).toBe(s0);
    const activity = currentActivity(s0.session) as ChoiceActivity;
    const s1 = apply(s0, { type: "selectOption", optionId: activity.correctOptionId }, { type: "verify", now: 0 });
    expect(s1.evaluation?.outcome).toBe("correct");
    expect(s1.session.scores.versionamento).toBe(15);
    expect(apply(s1, { type: "selectOption", optionId: "a" }).selectedOption).toBe(activity.correctOptionId);
    const s2 = apply(s1, { type: "continue" });
    expect(s2.evaluation).toBeNull();
    expect(s2.session.current?.activityId).not.toBe(activity.id);
  });

  it("terminal: comandos ficam bloqueados em atividade de múltipla escolha", () => {
    const s0 = initialAppState();
    expect(apply(s0, { type: "run", input: "git init" })).toBe(s0);
  });

  it("terminal: executa, ecoa, verifica e reinicia", () => {
    const s0 = atGitInit();
    expect(currentActivity(s0.session)?.id).toBe("git-init-1");
    expect(s0.repo.initialized).toBe(false);

    const ran = apply(s0, { type: "run", input: "git init" });
    expect(ran.repo.initialized).toBe(true);
    expect(ran.lines.some((l) => l.kind === "input" && l.text === "git init")).toBe(true);
    expect(ran.effects).toEqual([{ type: "init" }]);

    const reset = apply(ran, { type: "resetTerminal" });
    expect(reset.repo.initialized).toBe(false);
    expect(reset.commands).toEqual([]);

    const verified = apply(ran, { type: "verify", now: 0 });
    expect(verified.evaluation?.outcome).toBe("correct");
    expect(verified.session.scores["git-init-clone"]).toBe(15);
    expect(apply(verified, { type: "run", input: "git status" })).toBe(verified);
  });

  it("clear limpa a tela e linhas têm ids únicos", () => {
    const s = apply(atGitInit(), { type: "run", input: "ls" }, { type: "run", input: "help" });
    expect(new Set(s.lines.map((l) => l.id)).size).toBe(s.lines.length);
    expect(apply(s, { type: "run", input: "clear" }).lines).toEqual([]);
  });

  it("pular troca a atividade sem alterar a pontuação", () => {
    const s0 = initialAppState();
    const s1 = apply(s0, { type: "skip", now: 0 });
    expect(s1.session.scores).toEqual(s0.session.scores);
    expect(s1.activityKey).toBe(s0.activityKey + 1);
  });

  it("dispensar a sugestão de revisão e selecionar conceito no grafo", () => {
    const s = apply(initialAppState(), { type: "dismissReview" }, { type: "selectConcept", conceptId: "git" });
    expect(s.reviewDismissed).toBe(true);
    expect(s.selectedConcept).toBe("git");
    expect(apply(s, { type: "selectConcept", conceptId: "git" }).selectedConcept).toBeNull();
  });
});

describe("layout do grafo", () => {
  it("toda seta aponta para a direita (pré-requisito em coluna anterior)", () => {
    for (const e of GRAPH_LAYOUT.edges) {
      expect(GRAPH_LAYOUT.nodes.get(e.from)!.x).toBeLessThan(GRAPH_LAYOUT.nodes.get(e.to)!.x);
    }
  });

  it("profundidade segue a maior cadeia de pré-requisitos", () => {
    expect(depthOf("versionamento")).toBe(0);
    expect(depthOf("git-init-clone")).toBe(4);
    expect(depthOf("gitflow")).toBe(10);
  });

  it("nós não se sobrepõem", () => {
    const boxes = [...GRAPH_LAYOUT.nodes.values()];
    for (const a of boxes)
      for (const b of boxes) if (a !== b) expect(a.x === b.x && a.y === b.y).toBe(false);
  });

  it("quebra rótulos longos em duas linhas", () => {
    expect(wrapLabel("Git")).toEqual(["Git"]);
    const lines = wrapLabel("Diretório de trabalho");
    expect(lines).toHaveLength(2);
    expect(lines.join(" ")).toBe("Diretório de trabalho");
    for (const l of lines) expect(l.length).toBeLessThanOrEqual(15);
  });
});
