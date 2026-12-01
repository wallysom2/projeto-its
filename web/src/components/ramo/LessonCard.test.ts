import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CONCEPTS } from "@/domain/concepts";
import { PRESENTATIONS } from "@/content/presentations";
import { LessonCard } from "./LessonCard";

const render = (id: (typeof CONCEPTS)[number]["id"]) => renderToString(createElement(LessonCard, { conceptId: id }));

describe("LessonCard (aula estruturada no chat)", () => {
  it.each(CONCEPTS.map((c) => [c.id] as const))("%s: renderiza todos os blocos da aula", (id) => {
    const p = PRESENTATIONS[id]!;
    const html = render(id);
    expect(html).toContain("Aula guiada");
    expect(html).toContain("A ideia");
    expect(html).toContain("Erro comum");
    expect(html).toContain("Para pensar");
    expect(html).toContain("Muda");
    expect(html).toContain("Fazer questionário");
    // o texto do HTML escapa aspas e <>, então confere pelo começo de cada campo
    const start = (text: string) => text.slice(0, 18).replace(/["<>&]/g, "");
    expect(html).toContain(start(p.commonMistake));
    expect(html).toContain(start(p.reflect));
  });

  it("mostra a demonstração animada dos conceitos com demo e o exemplo dos outros", () => {
    const withDemo = CONCEPTS.filter((c) => PRESENTATIONS[c.id]?.demo);
    expect(withDemo.length).toBeGreaterThan(0);
    for (const c of withDemo) expect(render(c.id), c.id).toMatch(/Antes|O que o comando mostra/);
    expect(render("git-add")).toContain("Antes");
    expect(render("git-status")).toContain("O que o comando mostra");
    expect(render("versionamento")).toContain("No dia a dia");
    expect(render("repositorio-git")).toContain("Exemplo");
  });

  it("conceitos de comando mostram a sintaxe e a do remoto mostra o remoto", () => {
    expect(render("git-add")).toContain("Sintaxe");
    expect(render("versionamento")).not.toContain("Sintaxe");
    expect(render("sincronizacao-remoto")).toContain("col:remote");
  });
});
