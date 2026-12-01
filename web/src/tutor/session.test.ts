import { describe, expect, it } from "vitest";
import { getActivity } from "@/content/activities";
import type { ChoiceActivity } from "@/content/types";
import { initialScores, type Scores, updateUnlocked } from "@/domain/progress";
import { evaluateChoice } from "./evaluate";
import {
  acceptReview,
  advance,
  BLOCK_SIZE,
  candidateConcepts,
  correctValueNow,
  createSession,
  currentActivity,
  eventFor,
  isLastOfBlock,
  isReviewing,
  markPresented,
  newSession,
  nextStep,
  openHint,
  pausedConcept,
  recordSolvedCommands,
  reviewReason,
  reviewSuggestion,
  type Session,
  sessionSummary,
  skip,
  startBlock,
  startWarmup,
  submit,
} from "./session";

const T = 0;

function withScores(partial: Partial<Scores>): Session {
  const scores = { ...initialScores(), ...partial };
  const base = createSession();
  return { ...base, scores, unlocked: updateUnlocked(scores, new Set()), startScores: scores };
}

const conceptOf = (s: Session) => currentActivity(s)?.conceptId;
const correct = (s: Session) => submit(s, "correct", T).session;
const wrong = (s: Session) => submit(s, "error", T).session;

/** Conceitos de base dominados, para chegar a um conceito de comando. */
const BASE_DONE: Partial<Scores> = {
  versionamento: 90,
  git: 90,
  "repositorio-git": 90,
  "repositorio-local": 90,
  "repositorio-remoto": 90,
  "diretorio-trabalho": 90,
};

describe("próximo passo e blocos (spec 04, D-020)", () => {
  it("o primeiro passo é Versionamento de código", () => {
    const s = createSession();
    expect(nextStep(s)).toMatchObject({ conceptId: "versionamento" });
    expect(nextStep(s)!.reason).toContain("primeiro conceito do caminho");
    expect(s.current).toBeNull();
  });

  it("começar um bloco abre o exercício 1 de 3, de múltipla escolha", () => {
    const s = startBlock(createSession());
    expect(s.block).toEqual({ conceptId: "versionamento", exercise: 1, size: BLOCK_SIZE });
    expect(currentActivity(s)?.kind).toBe("choice");
  });

  it("o bloco tem 3 exercícios e depois volta ao mapa", () => {
    let s = startBlock(createSession());
    const seen: string[] = [];
    for (let i = 1; i <= 3; i++) {
      expect(s.block!.exercise).toBe(i);
      seen.push(s.current!.activityId);
      // com dica aberta (correct_one_hint, +25), a pontuação só chega a 80 no limite do
      // bloco (75), então o bloco termina pelos 3 exercícios, não pelo domínio (80)
      s = openHint(s, T);
      s = correct(s);
      expect(isLastOfBlock(s)).toBe(i === 3);
      s = advance(s);
    }
    expect(s.block).toBeNull();
    expect(s.current).toBeNull();
    expect(new Set(seen).size).toBe(3);
    expect(s.scores.versionamento).toBe(75);
  });

  it("o bloco termina antes se o conceito chega a 80", () => {
    let s = startBlock(withScores({ versionamento: 75 }));
    s = correct(s); // 100 (clampado)
    expect(isLastOfBlock(s)).toBe(true);
    expect(advance(s).block).toBeNull();
  });

  it("pular conta como exercício e não repete a mesma atividade em seguida", () => {
    let s = startBlock(createSession());
    const first = s.current!.activityId;
    s = skip(s, T);
    expect(s.block!.exercise).toBe(2);
    expect(s.current!.activityId).not.toBe(first);
    expect(s.skipped).toEqual([{ activityId: first, at: T }]);
    expect(s.scores.versionamento).toBe(0);
  });

  it("depois do bloco, o próximo passo pode ser o mesmo conceito", () => {
    let s = startBlock(createSession());
    // com dica aberta a cada exercício, a pontuação fica em 75 após o bloco (abaixo de 80)
    for (let i = 0; i < 3; i++) s = advance(correct(openHint(s, T)));
    expect(s.scores.versionamento).toBe(75);
    expect(nextStep(s)?.conceptId).toBe("versionamento");
    s = startBlock(s);
    // as atividades menos concluídas vêm primeiro; todas já foram feitas uma vez
    expect(s.block!.exercise).toBe(1);
  });

  it("aluno que acerta tudo sem dica conclui o MVP em blocos", () => {
    let s = createSession();
    let exercises = 0;
    let blocks = 0;
    while (nextStep(s) && blocks < 100) {
      s = startBlock(s);
      blocks++;
      while (s.current) {
        s = advance(correct(s));
        exercises++;
      }
    }
    expect(candidateConcepts(s)).toEqual([]);
    expect(exercises).toBe(18 * 2); // 2 acertos de +40 por conceito para chegar a 80 (D-028)
    expect(blocks).toBe(18);
  });

  it("marca a apresentação como vista", () => {
    const s = markPresented(createSession(), "git");
    expect(s.presented.has("git")).toBe(true);
    expect(markPresented(s, "git")).toBe(s);
  });
});

describe("avaliação e dicas (spec 02 e 04)", () => {
  it("1 dica e acerto → correct_one_hint (+25)", () => {
    let s = openHint(startBlock(createSession()), T);
    expect(s.current!.hintsUsed).toBe(1);
    expect(correctValueNow(s.current!)).toBe(25);
    const r = submit(s, "correct", T);
    expect(r.event).toBe("correct_one_hint");
    s = r.session;
    expect(s.scores.versionamento).toBe(25);
  });

  it("não abre mais de 3 dicas", () => {
    let s = startBlock(createSession());
    for (let i = 0; i < 5; i++) s = openHint(s, T);
    expect(s.current!.hintsUsed).toBe(3);
    expect(correctValueNow(s.current!)).toBe(15);
  });

  it("erro na 1ª tentativa (−10), depois erro após tentativa (−5)", () => {
    const s0 = startBlock(withScores({ versionamento: 20 }));
    const r1 = submit(s0, "error", T);
    expect(r1.event).toBe("error_first_try");
    const r2 = submit(r1.session, "error", T);
    expect(r2.event).toBe("error_after_help");
    expect(r2.session.scores.versionamento).toBe(5);
  });

  it("parcial vale uma vez por atividade", () => {
    const base = { activityId: "x", attempts: 1, hintsUsed: 0, partialGiven: false, consecutiveErrors: 0, solved: false, reason: "" };
    expect(eventFor(base, "partial")).toBe("partial");
    expect(eventFor({ ...base, partialGiven: true }, "partial")).toBe("error_after_help");
    expect(eventFor({ ...base, attempts: 0, hintsUsed: 2 }, "correct")).toBe("correct_many_hints");
    // acertar só depois de errar vale menos que acertar de primeira (D-034)
    expect(eventFor({ ...base, attempts: 1 }, "correct")).toBe("correct_after_error");
  });

  it("integração com a avaliação de múltipla escolha", () => {
    const s = startBlock(createSession());
    const activity = getActivity(s.current!.activityId) as ChoiceActivity;
    const other = activity.options.find((o) => o.id !== activity.correctOptionId)!;
    expect(evaluateChoice(activity, other.id).outcome).toBe("error");
    expect(evaluateChoice(activity, activity.correctOptionId).outcome).toBe("correct");
  });

  it("acerto depois de erro vale +15 e mostra o valor certo ao estudante", () => {
    const wrongFirst = wrong(startBlock(createSession()));
    expect(correctValueNow(wrongFirst.current!)).toBe(15);
    const r = submit(wrongFirst, "correct", T);
    expect(r.event).toBe("correct_after_error");
    expect(r.session.scores.versionamento).toBe(15); // o erro não passa de 0; depois +15
  });

  it("não aceita verificação depois de concluída", () => {
    const s = correct(startBlock(createSession()));
    expect(() => submit(s, "correct", T)).toThrow(/concluída/);
  });
});

describe("revisão de pré-requisito (D-021)", () => {
  /** Bloco de git add com Staging area em 72. */
  function gitAddBlock(): Session {
    // Com Staging area em 72, o próximo bloco seria dela (nível menor); por isso o exercício
    // de git add é posicionado direto, como se o bloco tivesse começado antes da queda.
    const s = startBlock(withScores({ ...BASE_DONE, "staging-area": 72 }));
    return {
      ...s,
      block: { conceptId: "git-add", exercise: 1, size: BLOCK_SIZE },
      current: { ...s.current!, activityId: "git-add-1" },
    };
  }

  it("sugere revisar só depois de 3 erros seguidos", () => {
    let s = gitAddBlock();
    s = wrong(s);
    s = wrong(s);
    expect(reviewSuggestion(s)).toBeNull();
    s = wrong(s);
    expect(reviewSuggestion(s)).toBe("staging-area");
    expect(reviewReason(s, "staging-area")).toContain("Staging area (72/100)");
  });

  it("revisa 1 atividade e volta ao mesmo exercício, com tentativas e dicas", () => {
    let s = gitAddBlock();
    const exercise = s.current!.activityId;
    s = openHint(s, T);
    s = wrong(wrong(wrong(s)));
    const scoreBefore = s.scores["git-add"];

    s = acceptReview(s, "staging-area");
    expect(isReviewing(s)).toBe(true);
    expect(conceptOf(s)).toBe("staging-area");
    expect(pausedConcept(s)).toBe("git-add");
    expect(s.reviews).toBe(1);
    expect(reviewSuggestion(s)).toBeNull();
    expect(s.block!.exercise).toBe(1);

    s = advance(correct(s));
    expect(isReviewing(s)).toBe(false);
    expect(s.current!.activityId).toBe(exercise);
    expect(s.current!.attempts).toBe(3);
    expect(s.current!.hintsUsed).toBe(1);
    expect(s.current!.consecutiveErrors).toBe(0);
    expect(s.scores["git-add"]).toBe(scoreBefore);
    expect(s.scores["staging-area"]).toBe(100);
    expect(s.block!.exercise).toBe(1);
  });

  it("pular a revisão também volta ao exercício", () => {
    let s = wrong(wrong(wrong(gitAddBlock())));
    const exercise = s.current!.activityId;
    s = skip(acceptReview(s, "staging-area"), T);
    expect(s.current!.activityId).toBe(exercise);
    expect(s.block!.exercise).toBe(1);
  });

  it("não sugere revisão em conceito sem pré-requisito", () => {
    const s = wrong(wrong(wrong(startBlock(createSession()))));
    expect(reviewSuggestion(s)).toBeNull();
  });

  it("sugere o pré-requisito mais fraco mesmo acima de 80, como no fluxo normal", () => {
    // fluxo real: ao chegar em git status, Diretório de trabalho e Staging area já passaram de 80
    let s = withScores({ ...BASE_DONE, "staging-area": 84, commit: 90, historico: 90, "git-init-clone": 90 });
    s = startBlock(s);
    expect(conceptOf(s)).toBe("git-status");
    s = wrong(wrong(wrong(s)));
    expect(reviewSuggestion(s)).toBe("staging-area");
  });

  it("parcial interrompe a sequência de erros", () => {
    let s = gitAddBlock();
    s = { ...s, current: { ...s.current!, activityId: "git-add-2" } };
    s = submit(wrong(s), "partial", T).session;
    expect(s.current!.consecutiveErrors).toBe(0);
  });
});

describe("sessão e resumo (spec 05)", () => {
  it("resume as mudanças desde o início da sessão", () => {
    let s = createSession(1000);
    s = startBlock(s);
    s = openHint(s, T);
    s = advance(correct(s)); // +25
    s = advance(correct(s)); // +40
    s = recordSolvedCommands(s, ["git init"]);
    const summary = sessionSummary(s);
    expect(summary.changes).toEqual([{ conceptId: "versionamento", before: 0, after: 65 }]);
    expect(summary.exercises).toBe(2);
    expect(summary.hints).toBe(1);
    expect(summary.reviews).toBe(0);
    expect(summary.commands).toEqual(["git init"]);
    expect(summary.next?.conceptId).toBe("versionamento");
  });

  it("lista conceitos liberados na sessão", () => {
    let s = withScores({ versionamento: 60 });
    s = startBlock(s);
    s = advance(correct(s)); // 100 (clampado) → libera Git
    expect(sessionSummary(s).unlockedNow).toEqual(["git"]);
  });

  it("nova sessão mantém pontuações e zera relógio e contagens", () => {
    let s = startBlock(createSession(0));
    s = advance(correct(s));
    s = newSession(s, 5000);
    expect(s.scores.versionamento).toBe(40);
    expect(s.startedAt).toBe(5000);
    expect(sessionSummary(s)).toMatchObject({ changes: [], exercises: 0, hints: 0, commands: [] });
    expect(s.block).toBeNull();
  });
});

describe("revisão espaçada no começo da sessão (D-036)", () => {
  const consolidated = { ...BASE_DONE, "staging-area": 90, commit: 90 };

  it("a primeira sessão não tem revisão", () => {
    expect(createSession().warmup).toEqual([]);
  });

  it("nova sessão separa até 2 conceitos consolidados antes, os menos vistos primeiro", () => {
    let s = withScores(consolidated);
    s = { ...s, lastSeen: { versionamento: 1, git: 1, "repositorio-git": 1, commit: 1 } };
    const next = newSession(s, 5000);
    expect(next.sessionIndex).toBe(2);
    expect(next.warmup).toHaveLength(2);
    // nunca vistos (lastSeen ausente) vêm antes dos vistos na sessão 1
    expect(next.warmup.every((id) => next.lastSeen[id] === undefined)).toBe(true);
    expect(next.warmup.every((id) => next.scores[id] >= 80)).toBe(true);
  });

  it("conceitos praticados na própria sessão não voltam como revisão", () => {
    let s = startBlock(createSession());
    s = advance(correct(s));
    s = advance(correct(s)); // versionamento chega a 80
    expect(s.scores.versionamento).toBe(80);
    expect(s.lastSeen.versionamento).toBe(1);
    expect(newSession(s, 1).warmup).toEqual(["versionamento"]);
  });

  it("responder ou pular tira o conceito da fila", () => {
    let s = { ...newSession({ ...withScores({ versionamento: 90, git: 90 }), lastSeen: {} }, 1) };
    expect(s.warmup).toEqual(["versionamento", "git"]);
    s = startWarmup(s);
    expect(s.block).toBeNull();
    expect(currentActivity(s)?.conceptId).toBe("versionamento");
    expect(currentActivity(s)?.kind).toBe("choice");
    s = advance(correct(s));
    expect(s.warmup).toEqual(["git"]);
    expect(s.current).toBeNull();
    s = skip(startWarmup(s), T);
    expect(s.warmup).toEqual([]);
  });
});
