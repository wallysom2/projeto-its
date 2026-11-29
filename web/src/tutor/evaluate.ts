// Avaliação das respostas (spec 04, "Avaliação").
import type { ChoiceActivity, CheckContext, TerminalActivity } from "@/content/types";

export type Outcome = "correct" | "partial" | "error";

export interface Evaluation {
  outcome: Outcome;
  /** Resultado de cada verificação (só para tarefas de terminal). */
  checks: { description: string; passed: boolean }[];
  /** Feedback da alternativa escolhida (só para múltipla escolha). */
  feedback?: string;
}

export function evaluateChoice(activity: ChoiceActivity, optionId: string): Evaluation {
  const option = activity.options.find((o) => o.id === optionId);
  if (!option) throw new Error(`Alternativa desconhecida: ${optionId}`);
  return { outcome: optionId === activity.correctOptionId ? "correct" : "error", checks: [], feedback: option.feedback };
}

export function evaluateTerminal(activity: TerminalActivity, ctx: CheckContext): Evaluation {
  const checks = activity.checks.map((c) => ({ description: c.description, passed: c.test(ctx) }));
  const passed = checks.filter((c) => c.passed).length;
  const outcome: Outcome = passed === checks.length ? "correct" : passed > 0 ? "partial" : "error";
  return { outcome, checks };
}
