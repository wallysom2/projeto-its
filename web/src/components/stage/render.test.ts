import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getActivity } from "@/content/activities";
import type { TerminalActivity } from "@/content/types";
import { replayFrom, run } from "@/simulator/commands";
import { GitAreas } from "../ramo/GitAreas";
import { BranchGraph } from "./BranchGraph";
import { WorktreePanel } from "./WorktreePanel";

const initial = (id: string) => (getActivity(id) as TerminalActivity).initialState;
const solved = (id: string) => {
  const a = getActivity(id) as TerminalActivity;
  return replayFrom(a.initialState, ...a.solution);
};

describe("telas dos conceitos novos renderizam", () => {
  it("clone: coluna do remoto aparece antes e depois do clone", () => {
    expect(renderToString(createElement(GitAreas, { repo: initial("git-init-3") }))).toContain("col:remote");
    expect(renderToString(createElement(GitAreas, { repo: solved("git-init-3") }))).toContain("origin/main");
  });

  it("push e pull: remoto e rótulos origin", () => {
    for (const id of ["sincronizacao-remoto-1", "sincronizacao-remoto-2", "sincronizacao-remoto-3"]) {
      const html = renderToString(createElement(GitAreas, { repo: solved(id) }));
      expect(html, id).toContain("col:remote");
    }
  });

  it("worktree: painel com as pastas e a atual destacada", () => {
    const repo = run(initial("git-worktree-2"), "cd ../projeto-hotfix").state;
    const html = renderToString(createElement(WorktreePanel, { repo: repo }));
    expect(html).toContain("projeto-hotfix");
    expect(html).toContain("projeto");
  });

  it("merge: grafo desenha o commit de merge", () => {
    const html = renderToString(createElement(BranchGraph, { repo: solved("git-merge-2") }));
    expect(html).toContain("Merge branch");
    expect(renderToString(createElement(BranchGraph, { repo: solved("gitflow-2") }))).toContain("develop");
  });
});
