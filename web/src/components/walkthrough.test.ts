import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "@/content/activities";
import type { TerminalActivity } from "@/content/types";
import { walkthroughFor } from "./walkthrough";

const terminal = ACTIVITIES.filter((a): a is TerminalActivity => a.kind === "terminal");

describe("caderno passo a passo", () => {
  it.each(terminal.map((a) => [a.id, a] as const))("%s: um passo por comando da solução, sem erros", (_, activity) => {
    const steps = walkthroughFor(activity);
    expect(steps.map((s) => s.command)).toEqual(activity.solution);
    for (const step of steps) expect(step.error, `${step.command}: ${step.text}`).toBe(false);
  });
});
