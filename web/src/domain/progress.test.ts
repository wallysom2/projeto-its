import { describe, expect, it } from "vitest";
import { CONCEPTS } from "./concepts";
import { conceptState, initialScores, missingPrerequisites, type Scores, updateUnlocked } from "./progress";

const withScores = (partial: Partial<Scores>): Scores => ({ ...initialScores(), ...partial });

describe("estados do grafo (spec 01)", () => {
  it("início da sessão", () => {
    const scores = initialScores();
    const unlocked = updateUnlocked(scores, new Set());
    expect(conceptState("versionamento", scores, unlocked)).toBe("nao-pronto");
    expect(conceptState("git", scores, unlocked)).toBe("bloqueado");
    expect(missingPrerequisites("git", scores)).toEqual([{ id: "versionamento", score: 0 }]);
    const emBreve = CONCEPTS.filter((c) => conceptState(c.id, scores, unlocked) === "em-breve");
    expect(emBreve).toHaveLength(5);
  });

  it("libera um conceito quando o pré-requisito chega a 70", () => {
    const scores = withScores({ versionamento: 70 });
    expect(conceptState("git", scores, updateUnlocked(scores, new Set()))).toBe("nao-pronto");
  });

  it("com vários pré-requisitos, exige todos ≥ 70", () => {
    const scores = withScores({ "diretorio-trabalho": 85, "staging-area": 60 });
    expect(conceptState("git-status", scores, updateUnlocked(scores, new Set()))).toBe("bloqueado");
    expect(missingPrerequisites("git-status", scores)).toEqual([{ id: "staging-area", score: 60 }]);
  });

  it("libera o git init sem Repositório remoto", () => {
    const scores = withScores({ "repositorio-local": 70 });
    expect(conceptState("git-init-clone", scores, updateUnlocked(scores, new Set()))).toBe("nao-pronto");
  });

  it("não bloqueia de novo quando um pré-requisito cai abaixo de 70", () => {
    const unlocked = updateUnlocked(withScores({ versionamento: 75 }), new Set());
    const dropped = withScores({ versionamento: 65 });
    expect(conceptState("git", dropped, updateUnlocked(dropped, unlocked))).toBe("nao-pronto");
  });

  it("classifica pela pontuação: <50, 50–79, ≥80", () => {
    const unlocked = new Set(["versionamento"] as const);
    expect(conceptState("versionamento", withScores({ versionamento: 49 }), unlocked)).toBe("nao-pronto");
    expect(conceptState("versionamento", withScores({ versionamento: 50 }), unlocked)).toBe("em-desenvolvimento");
    expect(conceptState("versionamento", withScores({ versionamento: 79 }), unlocked)).toBe("em-desenvolvimento");
    expect(conceptState("versionamento", withScores({ versionamento: 80 }), unlocked)).toBe("apto");
  });

  it("conceito fora do MVP fica 'em breve' mesmo com pré-requisitos atendidos", () => {
    const scores = withScores({ historico: 100, branch: 100 });
    expect(conceptState("git-merge", scores, updateUnlocked(scores, new Set()))).toBe("em-breve");
  });
});
