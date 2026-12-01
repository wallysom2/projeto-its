// Formato das atividades (spec 04).
import type { ConceptId } from "@/domain/concepts";
import type { RepoState } from "@/simulator/repo";

export type Hints = readonly [string, string, string];

interface BaseActivity {
  id: string;
  conceptId: ConceptId;
  prompt: string;
  /** Exatamente 3 dicas, da mais geral à mais específica. */
  hints: Hints;
}

export interface ChoiceOption {
  id: string;
  text: string;
  /** Explica por que a alternativa está certa ou errada, com foco no equívoco frequente. */
  feedback: string;
}

export interface ChoiceActivity extends BaseActivity {
  kind: "choice";
  options: readonly ChoiceOption[];
  correctOptionId: string;
}

export interface CommandEntry {
  input: string;
  error: boolean;
}

/** O que uma verificação pode observar: o estado final e os comandos digitados. */
export interface CheckContext {
  state: RepoState;
  commands: readonly CommandEntry[];
}

export interface TerminalCheck {
  description: string;
  test: (ctx: CheckContext) => boolean;
}

export interface TerminalActivity extends BaseActivity {
  kind: "terminal";
  initialState: RepoState;
  checks: readonly TerminalCheck[];
  /** Uma sequência de comandos que resolve a atividade. Usada nos testes e no caderno passo a passo (mostrado após várias tentativas sem acerto). */
  solution: readonly string[];
}

export type Activity = ChoiceActivity | TerminalActivity;
