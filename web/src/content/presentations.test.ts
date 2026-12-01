import { describe, expect, it } from "vitest";
import { CONCEPTS } from "@/domain/concepts";
import { run } from "@/simulator/commands";
import { CONCEPT_INTROS } from "./intros";
import { PRESENTATIONS } from "./presentations";

const mvp = CONCEPTS.filter((c) => c.inMvp);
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

describe("apresentações dos conceitos (spec 05)", () => {
  it("todo conceito do MVP tem apresentação, e só eles", () => {
    expect(Object.keys(PRESENTATIONS).sort()).toEqual(mvp.map((c) => c.id).sort());
  });

  it.each(mvp.map((c) => [c.id] as const))("%s: campos obrigatórios e demonstração ou exemplo", (id) => {
    const p = PRESENTATIONS[id]!;
    for (const field of [p.headline, p.summary, p.changes, p.unchanged, p.commonMistake, p.reflect]) expect(field.trim()).not.toBe("");
    // frase termina em ponto seguido de maiúscula ("git add ." não conta)
    expect(p.summary.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/).length).toBeLessThanOrEqual(2);
    expect(Boolean(p.demo) || Boolean(p.example)).toBe(true);
    expect(Boolean(p.syntax)).toBe(COMMAND_CONCEPTS.has(id));
  });

  it.each(mvp.map((c) => [c.id] as const))("%s: erro comum em 1 ou 2 frases e intro curta sem repetir o summary", (id) => {
    const p = PRESENTATIONS[id]!;
    const sentences = (text: string) => text.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/).map((t) => t.trim().toLowerCase());
    expect(sentences(p.commonMistake).length).toBeLessThanOrEqual(2);
    const intro = CONCEPT_INTROS[id]!;
    expect(intro.split(/\s+/).length).toBeLessThanOrEqual(70);
    const repeated = sentences(intro).filter((sentence) => sentences(p.summary).includes(sentence));
    expect(repeated, "intro repete uma frase do summary").toEqual([]);
  });

  it.each(mvp.filter((c) => PRESENTATIONS[c.id]?.demo).map((c) => [c.id] as const))(
    "%s: o comando da demonstração roda sem erro",
    (id) => {
      const { before, command } = PRESENTATIONS[id]!.demo!;
      const r = run(before, command);
      expect(r.error).toBe(false);
      // git status não muda o estado; os outros comandos precisam mostrar uma mudança
      if (id === "git-status") expect(r.state).toBe(before);
      else expect(r.state).not.toEqual(before);
    },
  );
});
