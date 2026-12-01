// Caderno passo a passo das tarefas de terminal: a solução da atividade, comando a comando,
// com a legenda do que cada um faz no repositório.
import type { TerminalActivity } from "@/content/types";
import { run } from "@/simulator/commands";
import { type Caption, captionFor } from "./captions";

export function walkthroughFor(activity: TerminalActivity): Caption[] {
  let state = activity.initialState;
  return activity.solution.map((command) => {
    const result = run(state, command);
    state = result.state;
    return captionFor(command, result);
  });
}
