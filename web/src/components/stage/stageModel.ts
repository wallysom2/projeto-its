// Lógica pura do palco animado (spec 06): o que cada comando anima, o que mudou no
// repositório, chips de estado e foco. Sem DOM, para ser testada isoladamente.
import type { ConceptId } from "@/domain/concepts";
import type { RunResult } from "@/simulator/commands";
import { computeStatus, headSnapshot, type RepoState } from "@/simulator/repo";

export type Area = "work" | "stage" | "repo";

/** Âncora de onde saem os comandos que não movem arquivos. */
export const TERMINAL = "term";

/** Arquivos da staging area que entram no próximo commit (diferentes do último commit). */
export function stagedPaths(repo: RepoState): string[] {
  const head = headSnapshot(repo);
  return Object.keys(repo.index)
    .filter((p) => head[p] !== repo.index[p])
    .sort();
}

// ---------------------------------------------------------------------------
// O que mudou
// ---------------------------------------------------------------------------

export interface Change {
  /** + entrou, − saiu, ~ mudou (mostrado como ↝). */
  sign: "+" | "-" | "~";
  text: string;
}

export function diffRepo(before: RepoState, after: RepoState): Change[] {
  const changes: Change[] = [];
  if (!before.initialized && after.initialized) changes.push({ sign: "+", text: "repositório criado (.git)" });

  for (const path of Object.keys(after.workingDir).sort()) {
    if (!(path in before.workingDir)) changes.push({ sign: "+", text: `${path} criado` });
    else if (before.workingDir[path] !== after.workingDir[path]) changes.push({ sign: "~", text: `${path} modificado` });
  }
  for (const path of Object.keys(before.workingDir).sort()) {
    if (!(path in after.workingDir)) changes.push({ sign: "-", text: `${path} removido` });
  }

  // A staging que o palco mostra é o que difere do último commit (stagedPaths), não o
  // índice cru, que guarda também os arquivos já commitados.
  const stagedBefore = new Set(stagedPaths(before));
  for (const path of stagedPaths(after)) {
    if (!stagedBefore.has(path)) changes.push({ sign: "+", text: `${path} na staging` });
    else if (before.index[path] !== after.index[path]) changes.push({ sign: "~", text: `${path} atualizado na staging` });
  }

  const added = after.commits.slice(before.commits.length);
  for (const c of added) changes.push({ sign: "+", text: `commit ${c.id} "${c.message}"` });
  if (added.length) changes.push({ sign: "~", text: `commits ${before.commits.length} → ${after.commits.length}` });

  if (Object.keys(before.branches).length > 1 || Object.keys(after.branches).length > 1) {
    for (const [name, id] of Object.entries(after.branches)) {
      if (!(name in before.branches)) changes.push({ sign: "+", text: `branch ${name} criada${id ? ` em ${id}` : ""}` });
      else if (before.branches[name] !== id) changes.push({ sign: "~", text: `ponteiro ${name} avançou para ${id ?? "o início"}` });
    }
    if (before.head !== after.head) changes.push({ sign: "~", text: `HEAD mudou de ${before.head} para ${after.head}` });
  }

  return changes;
}

// ---------------------------------------------------------------------------
// Chips de estado
// ---------------------------------------------------------------------------

export interface StageStats {
  initialized: boolean;
  files: number;
  staged: number;
  commits: number;
  /** Nada modificado, não rastreado ou preparado. */
  clean: boolean;
}

export function stageStats(repo: RepoState): StageStats {
  const status = computeStatus(repo);
  return {
    initialized: repo.initialized,
    files: Object.keys(repo.workingDir).length,
    staged: stagedPaths(repo).length,
    commits: repo.commits.length,
    clean: repo.initialized && status.staged.length === 0 && status.modified.length === 0 && status.untracked.length === 0,
  };
}

// ---------------------------------------------------------------------------
// Plano de animação de um comando
// ---------------------------------------------------------------------------

/** Alvos são os `data-k` do palco: `term`, `col:work`, `work:<arquivo>`, `stage:<arquivo>`, `repo:<id>`. */
export interface Flight {
  from: string;
  to: string;
  /** move: leva algo de uma área a outra; probe: vai vazada e volta (só leitura); fail: estoura com X. */
  kind: "move" | "probe" | "fail";
}

export interface Tag {
  target: string;
  text: string;
  tone: "ok" | "warn" | "fail";
}

export interface StagePlan {
  flights: Flight[];
  tags: Tag[];
  /** Elementos que pulsam (arquivo criado ou editado). */
  pulses: string[];
  /** Área que falhou (mostra X), se houver. */
  failed: Area | null;
}

const EMPTY: StagePlan = { flights: [], tags: [], pulses: [], failed: null };

/** Classifica um erro do simulador na área e no motivo mostrados no palco. */
export function failureFor(result: Pick<RunResult, "error" | "lines">): { area: Area; label: string } | null {
  if (!result.error) return null;
  const text = result.lines.map((l) => l.text).join("\n");
  if (/not a git repository/.test(text)) return { area: "repo", label: "sem repositório" };
  if (/nothing (added )?to commit/.test(text)) return { area: "repo", label: "nada preparado" };
  if (/commit message is required|requires a value/.test(text)) return { area: "repo", label: "falta a mensagem" };
  if (/pathspec .* did not match/.test(text)) return { area: "work", label: "arquivo não existe" };
  if (/Nothing specified/.test(text)) return { area: "stage", label: "nada especificado" };
  if (/does not have any commits/.test(text)) return { area: "repo", label: "sem commits" };
  return null;
}

const normalize = (cmd: string) => cmd.trim().replace(/\s+/g, " ");

export function planFor(command: string, result: Pick<RunResult, "error" | "lines" | "effects" | "state">, before: RepoState): StagePlan {
  const cmd = normalize(command);
  const failure = failureFor(result);
  if (failure) {
    return {
      ...EMPTY,
      flights: [{ from: TERMINAL, to: `col:${failure.area}`, kind: "fail" }],
      tags: [{ target: `col:${failure.area}`, text: failure.label, tone: "fail" }],
      failed: failure.area,
    };
  }
  if (result.error) return EMPTY;

  const plan: StagePlan = { flights: [], tags: [], pulses: [], failed: null };
  for (const effect of result.effects) {
    if (effect.type === "init") {
      plan.flights.push({ from: TERMINAL, to: "col:stage", kind: "move" }, { from: TERMINAL, to: "col:repo", kind: "move" });
      // As colunas também pulsam: sem a âncora do terminal (apresentação), é o que anima.
      plan.pulses.push("col:stage", "col:repo");
      plan.tags.push({ target: "col:repo", text: "repositório criado", tone: "ok" });
    } else if (effect.type === "add") {
      for (const path of effect.paths) plan.flights.push({ from: `work:${path}`, to: `stage:${path}`, kind: "move" });
      // Uma etiqueta só: no arquivo, se for um; na coluna, se forem vários (não cobre os nomes).
      plan.tags.push(
        effect.paths.length === 1
          ? { target: `stage:${effect.paths[0]}`, text: "preparado", tone: "ok" }
          : { target: "col:stage", text: `${effect.paths.length} preparados`, tone: "ok" },
      );
    } else if (effect.type === "commit") {
      // Depois do commit os chips da staging somem; as bolinhas saem da coluna, uma por arquivo.
      const count = Math.max(1, stagedPaths(before).length);
      for (let i = 0; i < count; i++) plan.flights.push({ from: "col:stage", to: `repo:${effect.id}`, kind: "move" });
      plan.tags.push({ target: `repo:${effect.id}`, text: "commit novo", tone: "ok" });
    } else if (effect.type === "branchCreate") {
      plan.pulses.push("col:repo");
      plan.tags.push({ target: "col:repo", text: `${effect.name} criada`, tone: "ok" });
    } else if (effect.type === "branchSwitch") {
      plan.pulses.push("col:repo");
      plan.tags.push({ target: "col:repo", text: `HEAD → ${effect.to}`, tone: "ok" });
    } else if (effect.type === "file") {
      plan.pulses.push(`work:${effect.path}`);
      plan.tags.push({ target: `work:${effect.path}`, text: effect.path in before.workingDir ? "modificado" : "novo", tone: "warn" });
    }
  }

  if (/^git status\b/.test(cmd)) {
    const files = Object.keys(result.state.workingDir).sort();
    plan.flights.push(...(files.length ? files.map((p) => `work:${p}`) : ["col:work"]).map((to) => ({ from: TERMINAL, to, kind: "probe" as const })));
  } else if (/^git log\b/.test(cmd)) {
    plan.flights.push(...[...result.state.commits].reverse().map((c) => ({ from: TERMINAL, to: `repo:${c.id}`, kind: "probe" as const })));
  }
  return plan;
}

// ---------------------------------------------------------------------------
// Foco
// ---------------------------------------------------------------------------

const FOCUS: Partial<Record<ConceptId, Area>> = {
  "diretorio-trabalho": "work",
  "staging-area": "stage",
  "git-add": "stage",
  commit: "repo",
  historico: "repo",
  "git-commit": "repo",
};

/** Área em destaque para o conceito; git init e git status envolvem todas (sem foco). */
export function focusFor(conceptId: ConceptId): Area | null {
  return FOCUS[conceptId] ?? null;
}

export const AREA_LABEL: Record<Area, string> = {
  work: "Diretório de trabalho",
  stage: "Staging area",
  repo: "Repositório local",
};
