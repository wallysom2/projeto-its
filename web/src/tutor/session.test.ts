import { describe, expect, it } from "vitest";
import { getActivity } from "@/content/activities";
import type { ChoiceActivity } from "@/content/types";
import { initialScores, type Scores, updateUnlocked } from "@/domain/progress";
import { evaluateChoice } from "./evaluate";
import {
  acceptReview,
  candidateConcepts,
  createSession,
  currentActivity,
  eventFor,
  openHint,
  reviewReason,
  reviewSuggestion,
  selectNext,
  type Session,
  skip,
  submit,
} from "./session";

const T = 0;

function sessionWith(partial: Partial<Scores>): Session {
  const scores = { ...initialScores(), ...partial };
  return selectNext({ ...createSession(), scores, unlocked: updateUnlocked(scores, new Set()) });
}

const conceptOf = (s: Session) => currentActivity(s)?.conceptId;

describe("sessão do tutor (spec 04)", () => {
  it("primeira atividade: Versionamento de código, múltipla escolha", () => {
    const s = createSession();
    const activity = currentActivity(s)!;
    expect(activity.conceptId).toBe("versionamento");
    expect(activity.kind).toBe("choice");
    expect(s.current!.reason).toContain("primeiro conceito do caminho");
  });

  it("dica gradual: 1 dica e acerto → correct_one_hint (+10)", () => {
    let s = openHint(createSession(), T);
    expect(s.current!.hintsUsed).toBe(1);
    expect(s.history.at(-1)!.event).toBe("help_request");
    const r = submit(s, "correct", T);
    expect(r.event).toBe("correct_one_hint");
    expect(r.session.scores.versionamento).toBe(10);
    s = r.session;
    expect(s.current!.solved).toBe(true);
  });

  it("não abre mais de 3 dicas", () => {
    let s = createSession();
    for (let i = 0; i < 5; i++) s = openHint(s, T);
    expect(s.current!.hintsUsed).toBe(3);
    expect(s.history).toHaveLength(3);
  });

  it("erro na 1ª tentativa sem dica (−5), depois erro após tentativa (−2)", () => {
    const s0 = sessionWith({ versionamento: 20 });
    const r1 = submit(s0, "error", T);
    expect(r1.event).toBe("error_first_try");
    const r2 = submit(r1.session, "error", T);
    expect(r2.event).toBe("error_after_help");
    expect(r2.session.scores.versionamento).toBe(13);
  });

  it("parcial vale uma vez por atividade; o segundo conta como error_after_help", () => {
    const s = sessionWith({ versionamento: 80, git: 80, "repositorio-git": 80, "repositorio-local": 80, "diretorio-trabalho": 80, "staging-area": 80, commit: 80, historico: 80, "git-init-clone": 80, "git-status": 80, "git-add": 80 });
    expect(conceptOf(s)).toBe("git-commit");
    const r1 = submit(s, "partial", T);
    expect(r1.event).toBe("partial");
    expect(r1.session.scores["git-commit"]).toBe(5);
    const r2 = submit(r1.session, "partial", T);
    expect(r2.event).toBe("error_after_help");
    expect(r2.session.scores["git-commit"]).toBe(3);
  });

  it("eventFor segue a tabela", () => {
    const base = { activityId: "x", attempts: 0, hintsUsed: 0, partialGiven: false, consecutiveErrors: 0, solved: false, reason: "" };
    expect(eventFor(base, "correct")).toBe("correct_no_hint");
    expect(eventFor({ ...base, hintsUsed: 2 }, "correct")).toBe("correct_many_hints");
    expect(eventFor({ ...base, hintsUsed: 1 }, "error")).toBe("error_after_help");
    expect(eventFor({ ...base, partialGiven: true }, "partial")).toBe("error_after_help");
  });

  it("acerto conclui a atividade e a próxima é outra do mesmo conceito", () => {
    const s0 = createSession();
    const first = s0.current!.activityId;
    const s1 = selectNext(submit(s0, "correct", T).session);
    expect(s1.completions[first]).toBe(1);
    expect(conceptOf(s1)).toBe("versionamento");
    expect(s1.current!.activityId).not.toBe(first);
  });

  it("avança de conceito ao chegar a 80", () => {
    let s = createSession();
    const seen: number[] = [];
    while (conceptOf(s) === "versionamento") {
      s = selectNext(submit(s, "correct", T).session);
      seen.push(s.scores.versionamento);
    }
    expect(seen.at(-1)).toBe(90);
    expect(conceptOf(s)).toBe("git");
    expect(s.current!.reason).toContain("Versionamento de código");
  });

  it("aluno que acerta tudo sem dica conclui o MVP", () => {
    let s = createSession();
    let steps = 0;
    while (s.current && steps < 200) {
      s = selectNext(submit(s, "correct", T).session);
      steps++;
    }
    expect(s.current).toBeNull();
    expect(candidateConcepts(s)).toEqual([]);
    expect(steps).toBe(12 * 6); // 6 acertos de +15 por conceito para chegar a 80
  });

  it("pular não altera a pontuação e registra a atividade pulada", () => {
    const s0 = createSession();
    const s1 = skip(s0, T);
    expect(s1.scores).toEqual(s0.scores);
    expect(s1.skipped).toEqual([{ activityId: s0.current!.activityId, at: T }]);
  });

  it("sugere revisar o pré-requisito após 2 erros seguidos", () => {
    let s = sessionWith({
      versionamento: 90, git: 90, "repositorio-git": 90, "repositorio-local": 90, "diretorio-trabalho": 90,
      "staging-area": 72, commit: 0,
    });
    // força uma atividade de git add (pré-requisito: Staging area)
    s = { ...s, current: { ...s.current!, activityId: "git-add-1" } };
    expect(reviewSuggestion(s)).toBeNull();
    s = submit(s, "error", T).session;
    expect(reviewSuggestion(s)).toBeNull();
    s = submit(s, "error", T).session;
    expect(reviewSuggestion(s)).toBe("staging-area");
    expect(reviewReason(s, "staging-area")).toContain("Staging area (72/100)");

    const reviewed = acceptReview(s, "staging-area");
    expect(conceptOf(reviewed)).toBe("staging-area");
    expect(reviewed.current!.reason).toContain("Revisão");
    expect(reviewed.reviewTarget).toBeNull();
  });

  it("não sugere revisão quando os pré-requisitos estão ≥ 80 ou quando não há pré-requisito", () => {
    let s = createSession(); // Versionamento não tem pré-requisito
    s = submit(submit(s, "error", T).session, "error", T).session;
    expect(reviewSuggestion(s)).toBeNull();
  });

  it("parcial interrompe a sequência de erros", () => {
    let s = sessionWith({ versionamento: 90, git: 90, "repositorio-git": 90, "repositorio-local": 90, "diretorio-trabalho": 90, "staging-area": 72 });
    s = { ...s, current: { ...s.current!, activityId: "git-add-2" } };
    s = submit(s, "error", T).session;
    s = submit(s, "partial", T).session;
    expect(s.current!.consecutiveErrors).toBe(0);
  });

  it("integração com a avaliação de múltipla escolha", () => {
    const s = createSession();
    const activity = getActivity(s.current!.activityId) as ChoiceActivity;
    const wrong = activity.options.find((o) => o.id !== activity.correctOptionId)!;
    expect(evaluateChoice(activity, wrong.id).outcome).toBe("error");
    expect(evaluateChoice(activity, activity.correctOptionId).outcome).toBe("correct");
  });

  it("não aceita verificação depois de concluída", () => {
    const s = submit(createSession(), "correct", T).session;
    expect(() => submit(s, "correct", T)).toThrow(/concluída/);
  });
});
