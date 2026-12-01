import { describe, expect, it } from "vitest";
import { CONCEPTS, type Concept, conceptStepLabel, effectivePrerequisites, findCycle, getConcept } from "./concepts";

describe("grafo de conceitos (spec 01)", () => {
  it("tem os 18 conceitos do briefing, todos no recorte do MVP (D-033)", () => {
    expect(CONCEPTS).toHaveLength(18);
    expect(CONCEPTS.filter((c) => c.inMvp)).toHaveLength(18);
  });

  it("não tem ids duplicados nem pré-requisitos inexistentes", () => {
    const ids = new Set(CONCEPTS.map((c) => c.id));
    expect(ids.size).toBe(CONCEPTS.length);
    for (const c of CONCEPTS) {
      for (const p of c.prerequisites) expect(ids.has(p), `${c.id} → ${p}`).toBe(true);
    }
  });

  it("não tem ciclos", () => {
    expect(findCycle()).toBeNull();
  });

  it("detecta um ciclo quando existe", () => {
    const cyclic = [
      { id: "git", label: "", level: 0, prerequisites: ["versionamento"], inMvp: true },
      { id: "versionamento", label: "", level: 0, prerequisites: ["git"], inMvp: true },
    ] as Concept[];
    expect(findCycle(cyclic)).not.toBeNull();
  });

  it("todo pré-requisito do MVP tem nível menor ou igual ao do conceito", () => {
    for (const c of CONCEPTS) {
      for (const p of c.prerequisites) expect(getConcept(p).level).toBeLessThanOrEqual(c.level);
    }
  });

  it("git init e git clone exigem Repositório local e Repositório remoto (D-033)", () => {
    expect(effectivePrerequisites("git-init-clone").map((p) => p.id)).toEqual(["repositorio-local", "repositorio-remoto"]);
  });

  it("lança erro para conceito desconhecido", () => {
    // @ts-expect-error id inválido de propósito
    expect(() => getConcept("inexistente")).toThrow(/desconhecido/);
  });

  it("numera as etapas pela ordem do grafo, com Versionamento como introdução", () => {
    expect(conceptStepLabel("versionamento")).toBe("Introdução - Versionamento de código");
    expect(conceptStepLabel("git")).toBe("Etapa 1 - Git");
    expect(conceptStepLabel("repositorio-git")).toBe("Etapa 2 - Repositório Git");
  });
});
