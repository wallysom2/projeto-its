import { describe, expect, it } from "vitest";
import { getActivity } from "@/content/activities";
import type { ChoiceActivity, TerminalActivity } from "@/content/types";
import { CONCEPTS, getConcept } from "@/domain/concepts";
import { initialScores, type Scores, updateUnlocked } from "@/domain/progress";
import { run } from "@/simulator/commands";
import { emptyRepo } from "@/simulator/repo";
import { BLOCK_SIZE, currentActivity } from "@/tutor/session";
import { type Action, type AppState, initialAppState, reducer } from "./appState";
import { captionFor } from "./captions";
import { depthOf, GRAPH_LAYOUT, layoutConcepts, neighborhood, NODE_H, nodeWidth } from "./graphLayout";

const apply = (state: AppState, ...actions: Action[]) => actions.reduce(reducer, state);

function withScores(partial: Partial<Scores>, presented: string[] = []): AppState {
  const base = initialAppState(1);
  const scores = { ...initialScores(), ...partial };
  return {
    ...base,
    session: {
      ...base.session,
      scores,
      unlocked: updateUnlocked(scores, new Set()),
      startScores: scores,
      presented: new Set(presented as never[]),
    },
  };
}

const answerRight = (s: AppState) => {
  const a = currentActivity(s.session) as ChoiceActivity;
  return apply(s, { type: "selectOption", optionId: a.correctOptionId }, { type: "verify", now: 0 });
};
const answerWrong = (s: AppState) => {
  const a = currentActivity(s.session) as ChoiceActivity;
  const other = a.options.find((o) => o.id !== a.correctOptionId)!;
  return apply(s, { type: "selectOption", optionId: other.id }, { type: "verify", now: 0 });
};

const BASE_DONE = {
  versionamento: 90,
  git: 90,
  "repositorio-git": 90,
  "repositorio-local": 90,
  "repositorio-remoto": 90,
  "diretorio-trabalho": 90,
} as const;

describe("telas da sessão (spec 05)", () => {
  it("começa no mapa, sem atividade", () => {
    const s = initialAppState();
    expect(s.screen).toBe("inicio");
    expect(s.session.current).toBeNull();
  });

  it("o relógio começa uma vez só", () => {
    const s = apply(initialAppState(), { type: "startClock", now: 500 }, { type: "startClock", now: 900 });
    expect(s.session.startedAt).toBe(500);
  });

  it("abre a conversa guiada na prática e marca o conceito como apresentado", () => {
    const s1 = apply(initialAppState(1), { type: "begin" });
    expect(s1.screen).toBe("pratica");
    expect(s1.session.block).toMatchObject({ conceptId: "versionamento", exercise: 1 });
    const s2 = apply(s1, { type: "practice" });
    expect(s2.screen).toBe("pratica");
    expect(s2.session.presented.has("versionamento")).toBe(true);
  });

  it("segunda visita vai direto à prática; rever a apresentação não perde o exercício", () => {
    const s = apply(withScores({}, ["versionamento"]), { type: "begin" });
    expect(s.screen).toBe("pratica");
    const answered = apply(s, { type: "selectOption", optionId: "a" });
    const back = apply(answered, { type: "showPresentation" }, { type: "practice" });
    expect(back.screen).toBe("pratica");
    expect(back.selectedOption).toBe("a");
    expect(back.session.current!.activityId).toBe(s.session.current!.activityId);
  });

  it("continua no chat e abre o próximo bloco após três exercícios", () => {
    let s = apply(initialAppState(1), { type: "begin" }, { type: "practice" });
    for (let i = 1; i <= BLOCK_SIZE; i++) {
      expect(s.session.block!.exercise).toBe(i);
      // com dica aberta (correct_one_hint, +25), a pontuação só chega a 75 no fim do
      // bloco, então ele termina pelos 3 exercícios, não por já ter atingido 80 (D-028)
      s = apply(s, { type: "hint", now: 0 });
      s = apply(answerRight(s), { type: "next" });
    }
    expect(s.screen).toBe("pratica");
    expect(s.session.scores.versionamento).toBe(75);
    expect(s.session.block).toMatchObject({ conceptId: "versionamento", exercise: 1 });
    expect(s.session.current).not.toBeNull();
  });

  it("com 80+, próxima questão continua no mesmo conceito; só o botão do mapa troca de conceito", () => {
    let s = apply(initialAppState(1), { type: "begin" }, { type: "openQuiz" });
    s = apply(answerRight(s), { type: "next" });
    s = apply(answerRight(s), { type: "next" }); // 40 + 40 = 80
    expect(s.session.scores.versionamento).toBe(80);
    expect(s.session.block).toMatchObject({ conceptId: "versionamento" });
    expect(s.quizOpen).toBe(true);
    expect(s.previousConcept).toBeNull();

    s = apply(answerRight(s), { type: "next" });
    expect(s.session.scores.versionamento).toBe(100);
    expect(s.session.block).toMatchObject({ conceptId: "versionamento" });

    s = apply(s, { type: "advanceToNextConcept" });
    expect(s.session.block).toMatchObject({ conceptId: "git" });
    expect(s.quizOpen).toBe(false);
    expect(s.previousConcept).toEqual({ conceptId: "versionamento", score: 100 });
  });

  it("revisão após 3 erros e volta ao mesmo exercício com o terminal como estava", () => {
    // bloco de git status com Staging area em 72 e um comando já digitado
    let s = withScores({ ...BASE_DONE, "staging-area": 72 }, ["staging-area", "git-status"]);
    s = apply(s, { type: "begin" });
    const task = getActivity("git-status-1") as TerminalActivity;
    s = {
      ...s,
      screen: "pratica",
      repo: task.initialState,
      session: {
        ...s.session,
        block: { conceptId: "git-status", exercise: 1, size: BLOCK_SIZE },
        current: { ...s.session.current!, activityId: task.id },
      },
    };
    // 3 verificações sem nada feito = 3 erros seguidos
    for (let i = 0; i < 3; i++) s = apply(s, { type: "verify", now: 0 });
    s = apply(s, { type: "run", input: "git status" });

    s = apply(s, { type: "acceptReview", conceptId: "staging-area" });
    expect(s.screen).toBe("revisao");
    expect(currentActivity(s.session)?.conceptId).toBe("staging-area");
    expect(s.paused?.commands.map((c) => c.input)).toEqual(["git status"]);

    s = apply(answerRight(s), { type: "next" });
    expect(s.screen).toBe("pratica");
    expect(s.session.current!.activityId).toBe("git-status-1");
    expect(s.session.current!.attempts).toBe(3);
    expect(s.commands.map((c) => c.input)).toEqual(["git status"]);
    expect(s.lines.some((l) => l.kind === "input" && l.text === "git status")).toBe(true);
    expect(s.paused).toBeNull();
  });

  it("pular a revisão também volta ao exercício", () => {
    let s = withScores({ ...BASE_DONE, "staging-area": 72 }, ["staging-area"]);
    s = apply(s, { type: "begin" });
    for (let i = 0; i < 3; i++) s = answerWrong(s);
    s = apply(s, { type: "acceptReview", conceptId: "diretorio-trabalho" });
    const resumeId = s.session.resume!.activityId;
    s = apply(s, { type: "skip", now: 0 });
    expect(s.screen).toBe("pratica");
    expect(s.session.current!.activityId).toBe(resumeId);
  });

  it("terminal: executa, legenda e verifica", () => {
    let s = withScores({ ...BASE_DONE, "staging-area": 90, commit: 90, historico: 90 }, ["git-init-clone"]);
    s = apply(s, { type: "begin" });
    expect(currentActivity(s.session)?.id).toBe("git-init-1");
    s = apply(s, { type: "run", input: "git init" });
    expect(s.repo.initialized).toBe(true);
    expect(s.caption?.text).toContain("repositório Git");
    // palco animado (spec 06): plano e "O que mudou" do último comando
    expect(s.stage?.changes).toEqual([{ sign: "+", text: "repositório criado (.git)" }]);
    expect(s.stage?.plan.tags[0].text).toBe("repositório criado");
    const failed = apply(s, { type: "run", input: 'git commit -m "x"' });
    expect(failed.stage?.plan.failed).toBe("repo");
    expect(failed.stage?.changes).toEqual([]);
    // Enter vazio não muda o palco nem dispara a animação de novo
    const blank = apply(failed, { type: "run", input: "   " });
    expect(blank.stageSeq).toBe(failed.stageSeq);
    expect(blank.stage).toBe(failed.stage);
    // reiniciar limpa o palco e avança o stageSeq (cancela a animação antiga)
    const reset = apply(failed, { type: "resetTerminal" });
    expect(reset.stage).toBeNull();
    expect(reset.stageSeq).toBe(failed.stageSeq + 1);
    s = apply(s, { type: "verify", now: 0 });
    expect(s.evaluation?.outcome).toBe("correct");
    expect(s.session.solvedCommands).toEqual(["git init"]);
    expect(apply(s, { type: "run", input: "git status" })).toBe(s);
  });

  it("comandos ficam bloqueados em múltipla escolha", () => {
    const s = apply(initialAppState(1), { type: "begin" }, { type: "practice" });
    expect(apply(s, { type: "run", input: "git init" })).toBe(s);
  });

  it("encerrar, voltar ao mapa e nova sessão", () => {
    let s = apply(initialAppState(1), { type: "begin" }, { type: "practice" });
    s = answerRight(s);
    s = apply(s, { type: "end" });
    expect(s.screen).toBe("resumo");
    const map = apply(s, { type: "backToMap" });
    expect(map.screen).toBe("inicio");
    expect(map.session.block).toBeNull();
    expect(map.session.scores.versionamento).toBe(40);
    const next = apply(s, { type: "newSession", now: 9000 });
    expect(next.session.startedAt).toBe(9000);
    expect(next.session.startScores.versionamento).toBe(40);
  });

  it("MVP concluído: começar leva ao resumo", () => {
    const all = Object.fromEntries(CONCEPTS.map((c) => [c.id, 90])) as Scores;
    expect(apply(withScores(all), { type: "begin" }).screen).toBe("resumo");
  });
});

describe("legendas dos comandos", () => {
  const repo = run(emptyRepo({ "a.txt": "a" }), "git init").state;
  it("descreve cada transformação", () => {
    expect(captionFor("git add a.txt", run(repo, "git add a.txt")).text).toContain("staging area");
    const committed = run(run(repo, "git add .").state, 'git commit -m "x"');
    expect(captionFor('git commit -m "x"', committed).text).toContain("Nasceu o commit");
    expect(captionFor("git status", run(repo, "git status")).text).toContain("Nada mudou");
  });
  it("erros usam a explicação do simulador", () => {
    const c = captionFor("git add nada", run(repo, "git add nada"));
    expect(c.error).toBe(true);
    expect(c.text).toContain("nada");
  });
});

describe("layout do mapa", () => {
  it("toda seta aponta para a direita", () => {
    for (const e of GRAPH_LAYOUT.edges) {
      expect(GRAPH_LAYOUT.nodes.get(e.from)!.x).toBeLessThan(GRAPH_LAYOUT.nodes.get(e.to)!.x);
    }
  });

  it("profundidade segue a maior cadeia de pré-requisitos", () => {
    expect(depthOf("versionamento")).toBe(0);
    expect(depthOf("git-init-clone")).toBe(4);
    expect(depthOf("gitflow")).toBe(10);
  });

  it.each(CONCEPTS.filter((c) => c.inMvp).map((c) => [c.id] as const))("vizinhança de %s tem de 5 a 8 nós ligados", (id) => {
    const ids = neighborhood(id);
    expect(ids[0]).toBe(id);
    expect(ids.length).toBeGreaterThanOrEqual(5);
    expect(ids.length).toBeLessThanOrEqual(8);
    const layout = layoutConcepts(ids);
    // todo nó tem ao menos uma seta dentro da vizinhança
    for (const n of ids) {
      const connected = layout.edges.some((e) => e.from === n || e.to === n);
      expect(connected, `${n} solto na vizinhança de ${id}`).toBe(true);
    }
  });

  it("a vizinhança inclui os pré-requisitos diretos", () => {
    for (const c of CONCEPTS.filter((c) => c.inMvp)) {
      const ids = neighborhood(c.id);
      for (const p of getConcept(c.id).prerequisites) expect(ids).toContain(p);
    }
  });

  it("nomes cabem numa linha e os nós não se sobrepõem", () => {
    const boxes = [...GRAPH_LAYOUT.nodes.values()];
    for (const b of boxes) expect(b.width).toBeGreaterThanOrEqual(nodeWidth(b.label, b.mono));
    for (const a of boxes)
      for (const b of boxes) {
        if (a === b) continue;
        const overlapX = a.x < b.x + b.width && b.x < a.x + a.width;
        const overlapY = a.y < b.y + NODE_H && b.y < a.y + NODE_H;
        expect(overlapX && overlapY, `${a.id} × ${b.id}`).toBe(false);
      }
  });

  it("omite a ligação redundante quando o caminho já aparece (Commit → git commit via Histórico)", () => {
    const edges = layoutConcepts(["commit", "historico", "git-commit"]).edges.map((e) => `${e.from}>${e.to}`);
    expect(edges).toEqual(["commit>historico", "historico>git-commit"]);
    // sem Histórico no mapa, a ligação direta volta a aparecer
    expect(layoutConcepts(["commit", "git-commit"]).edges).toHaveLength(1);
  });

  it("comandos usam fonte mono e há rótulos curtos", () => {
    expect(GRAPH_LAYOUT.nodes.get("git-add")!.mono).toBe(true);
    expect(GRAPH_LAYOUT.nodes.get("commit")!.mono).toBe(false);
    expect(GRAPH_LAYOUT.nodes.get("historico")!.label).toBe("Histórico");
  });
});

describe("autorregulação e relógio (D-031)", () => {
  it("o estudante abre e fecha o questionário, e a atividade fica guardada", () => {
    let s = apply(initialAppState(1), { type: "begin" }, { type: "openQuiz" });
    const activityId = s.session.current!.activityId;
    s = apply(s, { type: "closeQuiz" });
    expect(s.quizOpen).toBe(false);
    expect(s.session.current!.activityId).toBe(activityId);
    s = apply(s, { type: "openQuiz" });
    expect(s.quizOpen).toBe(true);
    expect(s.session.current!.activityId).toBe(activityId);
  });

  it("com o pomodoro desligado o tempo não conta e, ao religar, recomeça do zero", () => {
    const min = 60_000;
    let s = apply(initialAppState(0), { type: "startClock", now: 1000 });
    s = apply(s, { type: "dismissTimeNotice" });
    s = apply(s, { type: "togglePomodoro", now: 1000 + 10 * min }); // desliga após 10 min
    expect(s.pomodoroEnabled).toBe(false);
    expect(s.clockMs).toBe(0);
    expect(s.clockSince).toBeNull();
    s = apply(s, { type: "togglePomodoro", now: 1000 + 40 * min }); // religa depois de 30 min
    expect(s.pomodoroEnabled).toBe(true);
    expect(s.clockMs).toBe(0);
    expect(s.clockSince).toBe(1000 + 40 * min);
    expect(s.timeNoticeDismissed).toBe(false);
  });
});

describe("revisão rápida no começo da nova sessão (D-036)", () => {
  it("a nova sessão abre com a revisão e depois segue para o próximo conceito", () => {
    let s = withScores({ versionamento: 90, git: 90 });
    s = apply(s, { type: "newSession", now: 9000 });
    expect(s.screen).toBe("revisao");
    expect(currentActivity(s.session)?.conceptId).toBe("versionamento");
    s = apply(answerRight(s), { type: "next" });
    expect(s.screen).toBe("revisao");
    expect(currentActivity(s.session)?.conceptId).toBe("git");
    s = apply(answerRight(s), { type: "next" });
    expect(s.screen).toBe("pratica");
    expect(s.session.block).toMatchObject({ conceptId: "repositorio-git" });
    expect(s.previousConcept).toBeNull();
  });

  it("errar na revisão rebaixa o conceito e ele volta a ser estudado", () => {
    let s = withScores({ versionamento: 85 });
    s = apply(s, { type: "newSession", now: 9000 });
    for (let i = 0; i < 3; i++) s = answerWrong(s); // -10, -5, -5
    expect(s.session.scores.versionamento).toBe(65);
    s = apply(answerRight(s), { type: "next" });
    expect(s.session.scores.versionamento).toBe(80); // +15 por acertar depois de errar
  });
});
