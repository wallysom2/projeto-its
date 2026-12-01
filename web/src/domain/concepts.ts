// Grafo de conceitos do ITS (briefing §3.3, spec 01).
// A ordem do array segue a tabela do briefing e é usada como desempate na recomendação.

export type ConceptId =
  | "versionamento"
  | "git"
  | "repositorio-git"
  | "repositorio-local"
  | "repositorio-remoto"
  | "diretorio-trabalho"
  | "staging-area"
  | "commit"
  | "historico"
  | "git-init-clone"
  | "git-status"
  | "git-add"
  | "git-commit"
  | "branch"
  | "git-merge"
  | "gitflow"
  | "sincronizacao-remoto"
  | "git-worktree";

export interface Concept {
  id: ConceptId;
  label: string;
  /** Rótulo usado no MVP, quando só parte do conceito é ensinada (D-017). */
  mvpLabel?: string;
  level: 0 | 1 | 2 | 3;
  prerequisites: ConceptId[];
  inMvp: boolean;
}

export const CONCEPTS: readonly Concept[] = [
  { id: "versionamento", label: "Versionamento de código", level: 0, prerequisites: [], inMvp: true },
  { id: "git", label: "Git", level: 0, prerequisites: ["versionamento"], inMvp: true },
  { id: "repositorio-git", label: "Repositório Git", level: 0, prerequisites: ["git"], inMvp: true },
  { id: "repositorio-local", label: "Repositório local", level: 1, prerequisites: ["repositorio-git"], inMvp: true },
  { id: "repositorio-remoto", label: "Repositório remoto", level: 1, prerequisites: ["repositorio-git"], inMvp: true },
  { id: "diretorio-trabalho", label: "Diretório de trabalho", level: 1, prerequisites: ["repositorio-local"], inMvp: true },
  { id: "staging-area", label: "Staging area", level: 1, prerequisites: ["diretorio-trabalho"], inMvp: true },
  { id: "commit", label: "Commit", level: 1, prerequisites: ["staging-area"], inMvp: true },
  { id: "historico", label: "Histórico de commits", level: 1, prerequisites: ["commit"], inMvp: true },
  {
    id: "git-init-clone",
    label: "git init e git clone",
    level: 2,
    prerequisites: ["repositorio-local", "repositorio-remoto"],
    inMvp: true,
  },
  { id: "git-status", label: "git status", level: 2, prerequisites: ["diretorio-trabalho", "staging-area"], inMvp: true },
  { id: "git-add", label: "git add", level: 2, prerequisites: ["staging-area"], inMvp: true },
  { id: "git-commit", label: "git commit", level: 2, prerequisites: ["commit", "historico"], inMvp: true },
  { id: "branch", label: "Branch", level: 2, prerequisites: ["historico"], inMvp: true },
  { id: "git-merge", label: "git merge", level: 3, prerequisites: ["branch"], inMvp: true },
  { id: "gitflow", label: "GitFlow", level: 3, prerequisites: ["branch", "git-merge"], inMvp: true },
  {
    id: "sincronizacao-remoto",
    label: "Sincronização com remoto (git push e git pull)",
    level: 3,
    prerequisites: ["repositorio-remoto", "historico"],
    inMvp: true,
  },
  { id: "git-worktree", label: "git worktree", level: 3, prerequisites: ["branch", "repositorio-local"], inMvp: true },
];

const BY_ID = new Map<ConceptId, Concept>(CONCEPTS.map((c) => [c.id, c]));

export function getConcept(id: ConceptId): Concept {
  const concept = BY_ID.get(id);
  if (!concept) throw new Error(`Conceito desconhecido: ${id}`);
  return concept;
}

export function displayLabel(concept: Concept): string {
  return concept.inMvp && concept.mvpLabel ? concept.mvpLabel : concept.label;
}

/**
 * Título da etapa no formato "Etapa N - Nome", seguindo a ordem do grafo (o primeiro
 * conceito, Versionamento, é a introdução): "Introdução - Versionamento de código",
 * "Etapa 1 - Git", "Etapa 2 - Repositório Git"...
 */
export function conceptStepLabel(id: ConceptId): string {
  const label = displayLabel(getConcept(id));
  const index = CONCEPTS.findIndex((concept) => concept.id === id);
  return index === 0 ? `Introdução - ${label}` : `Etapa ${index} - ${label}`;
}

/**
 * Pré-requisitos considerados para liberação no MVP: apenas os que também estão no MVP
 * (spec 01, regras 2 e 3). Assim, "Repositório remoto" não bloqueia o `git init`.
 */
export function effectivePrerequisites(id: ConceptId): Concept[] {
  return getConcept(id)
    .prerequisites.map(getConcept)
    .filter((p) => p.inMvp);
}

/** Todos os pré-requisitos (diretos e indiretos) de um conceito, considerados só no MVP. */
export function allPrerequisites(id: ConceptId): ConceptId[] {
  const seen = new Set<ConceptId>();
  const stack = effectivePrerequisites(id).map((c) => c.id);
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (seen.has(current)) continue;
    seen.add(current);
    for (const prereq of effectivePrerequisites(current)) stack.push(prereq.id);
  }
  return [...seen];
}

/** Retorna um ciclo encontrado no grafo (lista de ids) ou null se o grafo for acíclico. */
export function findCycle(concepts: readonly Concept[] = CONCEPTS): ConceptId[] | null {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const state = new Map<ConceptId, "visiting" | "done">();
  const stack: ConceptId[] = [];

  const visit = (id: ConceptId): ConceptId[] | null => {
    const s = state.get(id);
    if (s === "done") return null;
    if (s === "visiting") return [...stack.slice(stack.indexOf(id)), id];
    state.set(id, "visiting");
    stack.push(id);
    for (const pre of byId.get(id)?.prerequisites ?? []) {
      const cycle = visit(pre);
      if (cycle) return cycle;
    }
    stack.pop();
    state.set(id, "done");
    return null;
  };

  for (const c of concepts) {
    const cycle = visit(c.id);
    if (cycle) return cycle;
  }
  return null;
}
