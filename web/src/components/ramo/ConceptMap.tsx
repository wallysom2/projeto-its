"use client";

import { useMemo } from "react";
import { CONCEPTS, type ConceptId, displayLabel, getConcept } from "@/domain/concepts";
import {
  type ConceptState,
  conceptState,
  MASTERY_THRESHOLD,
  missingPrerequisites,
  type Scores,
  STATE_LABEL,
  UNLOCK_THRESHOLD,
} from "@/domain/progress";
import { layoutConcepts, neighborhood, NODE_H } from "../graphLayout";

/** Estado do modelo → visual do Ramo (ConceptMap). */
const NODE_CLASS: Record<ConceptState, string> = {
  apto: "rm-cnode--done",
  "em-desenvolvimento": "rm-cnode--progress",
  "nao-pronto": "rm-cnode--open",
  bloqueado: "rm-cnode--locked",
  "em-breve": "rm-cnode--locked",
};

const MAP_LABEL: Record<ConceptState, string> = {
  apto: "consolidado",
  "em-desenvolvimento": "em desenvolvimento",
  "nao-pronto": "liberado",
  bloqueado: "bloqueado",
  "em-breve": "em breve",
};

/** Pontuação embaixo do nome; liberado com 0, bloqueado e em breve mostram só o nome (como no protótipo). */
function subText(state: ConceptState, score: number): string | null {
  if (state === "bloqueado" || state === "em-breve") return null;
  if (state === "nao-pronto" && score === 0) return null;
  return `${score}/100`;
}

const isLocked = (state: ConceptState) => state === "bloqueado" || state === "em-breve";

interface Props {
  focus: ConceptId | null;
  scores: Scores;
  unlocked: ReadonlySet<ConceptId>;
  full: boolean;
  selected: ConceptId | null;
  onSelect: (id: ConceptId) => void;
  /** Praticar de novo um conceito já liberado (inclusive consolidado), a partir do mapa. */
  onRevisit?: (id: ConceptId) => void;
}

export function ConceptMap({ focus, scores, unlocked, full, selected, onSelect, onRevisit }: Props) {
  const ids = useMemo(() => (full || !focus ? CONCEPTS.map((c) => c.id) : neighborhood(focus)), [full, focus]);
  const { nodes, edges, width, height } = useMemo(() => layoutConcepts(ids), [ids]);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Mapa de conceitos">
          {edges.map((e) => {
            const done = scores[e.from] >= MASTERY_THRESHOLD && scores[e.to] >= MASTERY_THRESHOLD;
            const locked = isLocked(conceptState(e.to, scores, unlocked));
            return (
              <path
                key={`${e.from}-${e.to}`}
                d={e.d}
                className={`rm-cedge ${done ? "rm-cedge--done" : ""}`}
                strokeDasharray={locked ? "4 3" : undefined}
              />
            );
          })}
          {ids.map((id) => {
            const node = nodes.get(id)!;
            const state = conceptState(id, scores, unlocked);
            const current = id === focus;
            const sub = subText(state, scores[id]);
            const tx = node.x + 14;
            return (
              <g
                key={id}
                className={`rm-cnode ${NODE_CLASS[state]} ${current ? "rm-cnode--current" : ""}`}
                role="button"
                tabIndex={0}
                aria-pressed={selected === id}
                aria-label={`${displayLabel(getConcept(id))}: ${MAP_LABEL[state]}, ${scores[id]} de 100${current ? ", próximo passo" : ""}`}
                onClick={() => onSelect(id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(id);
                  }
                }}
              >
                <title>{`${displayLabel(getConcept(id))} · ${MAP_LABEL[state]}`}</title>
                <rect x={node.x} y={node.y} width={node.width} height={NODE_H} rx={10} />
                <text className={node.mono ? "rm-cnode-mono" : undefined} x={tx} y={sub ? node.y + 16 : node.y + NODE_H / 2}>
                  {node.label}
                </text>
                {sub && (
                  <text className="rm-cnode-sub" x={tx} y={node.y + 31}>
                    {sub}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs text-ink-muted" aria-label="Legenda do mapa">
        <li>
          <span className="text-accent">●</span> consolidado (80+)
        </li>
        <li>
          <span className="text-warning">●</span> em desenvolvimento
        </li>
        <li>○ liberado</li>
        <li>--- bloqueado</li>
      </ul>
      {selected && <ConceptDetail id={selected} scores={scores} unlocked={unlocked} onRevisit={onRevisit} />}
    </div>
  );
}

function ConceptDetail({
  id,
  scores,
  unlocked,
  onRevisit,
}: {
  id: ConceptId;
  scores: Scores;
  unlocked: ReadonlySet<ConceptId>;
  onRevisit?: (id: ConceptId) => void;
}) {
  const concept = getConcept(id);
  const state = conceptState(id, scores, unlocked);
  const missing = missingPrerequisites(id, scores);
  const canRevisit = onRevisit && (state === "apto" || state === "em-desenvolvimento" || state === "nao-pronto");
  return (
    <div className="m-0 flex flex-col gap-2 rounded-md bg-surface-sunk px-3 py-2 text-sm" aria-live="polite">
      <p className="m-0">
        <strong>{displayLabel(concept)}</strong> · {STATE_LABEL[state]}
        {state !== "em-breve" && <span className="text-ink-muted"> · {scores[id]}/100</span>}
        {state === "em-breve" && <span className="text-ink-muted"> · entra numa próxima versão do tutor.</span>}
        {state === "bloqueado" && missing.length > 0 && (
          <span className="text-ink-muted">
            {" "}
            · para liberar, cada pré-requisito precisa de {UNLOCK_THRESHOLD}:{" "}
            {missing.map((m) => `${displayLabel(getConcept(m.id))} ${m.score}/${UNLOCK_THRESHOLD}`).join(", ")}.
          </span>
        )}
      </p>
      {canRevisit && (
        <button type="button" className="rm-btn rm-btn--ghost self-start text-xs" onClick={() => onRevisit!(id)}>
          {state === "apto" ? "Praticar novamente" : "Continuar praticando"}
        </button>
      )}
    </div>
  );
}
