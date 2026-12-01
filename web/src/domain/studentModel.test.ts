import { describe, expect, it } from "vitest";
import { initialScores, type Scores } from "./progress";
import {
  applyEvent,
  correctEvent,
  EVENT_DELTA,
  type EvidenceEvent,
  type EvidenceRecord,
  errorEvent,
  explainRecord,
} from "./studentModel";

const withScore = (commit: number): Scores => ({ ...initialScores(), commit });

describe("modelo do aluno (spec 02)", () => {
  it("segue a tabela do briefing §4.4 (D-028)", () => {
    expect(EVENT_DELTA).toEqual({
      correct_no_hint: 40,
      correct_one_hint: 25,
      correct_many_hints: 15,
      correct_after_error: 15,
      partial: 15,
      error_first_try: -10,
      error_after_help: -5,
      help_request: 0,
      diagnostic_pass: 80,
    });
  });

  it("aluno que acerta sem dica: 40, 80, 100 (clampado)", () => {
    let scores = withScore(0);
    const seen: number[] = [];
    for (let i = 0; i < 3; i++) {
      scores = applyEvent(scores, "commit", "a1", "correct_no_hint", 0).scores;
      seen.push(scores.commit);
    }
    expect(seen).toEqual([40, 80, 100]);
  });

  it("não passa de 100", () => {
    expect(applyEvent(withScore(95), "commit", "a1", "correct_no_hint").scores.commit).toBe(100);
  });

  it("aluno que erra: não fica negativo", () => {
    expect(applyEvent(withScore(3), "commit", "a1", "error_first_try").scores.commit).toBe(0);
  });

  it("desempenho misto: 40 → 30 → 30 → 55, com 3 registros", () => {
    let scores = withScore(40);
    const history: EvidenceRecord[] = [];
    const events: EvidenceEvent[] = [errorEvent(0, 0), "help_request", correctEvent(1)];
    for (const e of events) {
      const r = applyEvent(scores, "commit", "a1", e, 0);
      scores = r.scores;
      history.push(r.record);
    }
    expect(history.map((r) => r.after)).toEqual([30, 30, 55]);
    expect(scores.commit).toBe(55);
  });

  it("altera só o conceito da atividade e não muta a entrada", () => {
    const scores = withScore(10);
    const { scores: next } = applyEvent(scores, "commit", "a1", "correct_no_hint");
    expect(scores.commit).toBe(10);
    expect(next.commit).toBe(50);
    expect({ ...next, commit: 10 }).toEqual(scores);
  });

  it("classifica acertos pelo número de dicas", () => {
    expect(correctEvent(0)).toBe("correct_no_hint");
    expect(correctEvent(1)).toBe("correct_one_hint");
    expect(correctEvent(2)).toBe("correct_many_hints");
    expect(correctEvent(3)).toBe("correct_many_hints");
  });

  it("erro após dica na primeira verificação é error_after_help", () => {
    expect(errorEvent(0, 0)).toBe("error_first_try");
    expect(errorEvent(0, 1)).toBe("error_after_help");
    expect(errorEvent(1, 0)).toBe("error_after_help");
  });

  it("lança erro para evento ou conceito desconhecido", () => {
    // @ts-expect-error evento inválido de propósito
    expect(() => applyEvent(withScore(0), "commit", "a1", "chute")).toThrow(/Evento desconhecido/);
    // @ts-expect-error conceito inválido de propósito
    expect(() => applyEvent(withScore(0), "nada", "a1", "partial")).toThrow(/Conceito desconhecido/);
  });

  it("explica a mudança em linguagem simples", () => {
    const { record } = applyEvent(withScore(35), "commit", "a1", "correct_no_hint");
    expect(explainRecord(record)).toBe("Commit: 35 → 75 (+40 porque você acertou sem dica)");
    const clamped = applyEvent(withScore(3), "commit", "a1", "error_first_try").record;
    expect(explainRecord(clamped)).toContain("limitado ao intervalo de 0 a 100");
  });
});
