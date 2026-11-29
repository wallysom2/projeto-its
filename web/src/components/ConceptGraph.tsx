"use client";

import { CONCEPTS, type ConceptId, displayLabel, getConcept } from "@/domain/concepts";
import {
  type ConceptState,
  conceptState,
  missingPrerequisites,
  type Scores,
  STATE_LABEL,
  UNLOCK_THRESHOLD,
} from "@/domain/progress";
import { GRAPH_LAYOUT, NODE_H, NODE_W } from "./graphLayout";

const STYLE: Record<ConceptState, { fill: string; stroke: string; text: string; dash?: string }> = {
  "em-breve": { fill: "#111a2b", stroke: "#334155", text: "#64748b", dash: "4 4" },
  bloqueado: { fill: "#162133", stroke: "#475569", text: "#94a3b8" },
  "nao-pronto": { fill: "#0b2536", stroke: "#38bdf8", text: "#e0f2fe" },
  "em-desenvolvimento": { fill: "#2e230b", stroke: "#fbbf24", text: "#fef3c7" },
  apto: { fill: "#0b2e20", stroke: "#34d399", text: "#d1fae5" },
};

function statusText(state: ConceptState, score: number): string {
  if (state === "em-breve") return "em breve";
  if (state === "bloqueado") return "bloqueado";
  if (state === "apto") return `✓ ${score}/100`;
  return `${score}/100`;
}

interface Props {
  scores: Scores;
  unlocked: ReadonlySet<ConceptId>;
  currentConcept: ConceptId | null;
  selected: ConceptId | null;
  onSelect: (id: ConceptId) => void;
}

export function ConceptGraph({ scores, unlocked, currentConcept, selected, onSelect }: Props) {
  const { nodes, edges, width, height } = GRAPH_LAYOUT;

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="min-w-[1100px]"
          role="group"
          aria-label="Grafo de conceitos e pré-requisitos"
        >
          <defs>
            <marker id="seta" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" fill="#64748b" />
            </marker>
          </defs>
          {edges.map((e) => {
            const met = getConcept(e.from).inMvp && scores[e.from] >= UNLOCK_THRESHOLD;
            return (
              <path
                key={`${e.from}-${e.to}`}
                d={e.d}
                fill="none"
                stroke={met ? "#94a3b8" : "#334155"}
                strokeWidth={met ? 1.6 : 1.2}
                markerEnd="url(#seta)"
              />
            );
          })}
          {CONCEPTS.map((c) => {
            const node = nodes.get(c.id)!;
            const state = conceptState(c.id, scores, unlocked);
            const style = STYLE[state];
            const score = scores[c.id];
            const isCurrent = c.id === currentConcept;
            const isSelected = c.id === selected;
            const showBar = state !== "em-breve" && state !== "bloqueado";
            const labelY = node.lines.length === 1 ? node.y + 21 : node.y + 15;
            return (
              <g
                key={c.id}
                role="button"
                tabIndex={0}
                aria-label={`${displayLabel(c)}: ${STATE_LABEL[state]}, ${score} de 100${isCurrent ? ", conceito atual" : ""}`}
                aria-pressed={isSelected}
                onClick={() => onSelect(c.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(c.id);
                  }
                }}
                className="cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-white"
              >
                {isCurrent && (
                  <rect
                    x={node.x - 5}
                    y={node.y - 5}
                    width={NODE_W + 10}
                    height={NODE_H + 10}
                    rx={14}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth={2}
                    className="graph-pulse"
                  />
                )}
                <rect
                  x={node.x}
                  y={node.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={10}
                  fill={style.fill}
                  stroke={isSelected ? "#ffffff" : style.stroke}
                  strokeWidth={isSelected ? 2.2 : 1.4}
                  strokeDasharray={style.dash}
                />
                <text x={node.x + NODE_W / 2} y={labelY} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={style.text}>
                  {node.lines.map((line, i) => (
                    <tspan key={i} x={node.x + NODE_W / 2} dy={i === 0 ? 0 : 13}>
                      {line}
                    </tspan>
                  ))}
                </text>
                <text
                  x={node.x + NODE_W / 2}
                  y={node.y + NODE_H - 9}
                  textAnchor="middle"
                  fontSize={9.5}
                  fill={style.text}
                  opacity={0.8}
                >
                  {statusText(state, score)}
                </text>
                {showBar && (
                  <rect
                    x={node.x + 8}
                    y={node.y + NODE_H - 4}
                    width={((NODE_W - 16) * score) / 100}
                    height={2}
                    rx={1}
                    fill={style.stroke}
                    className="transition-all duration-500"
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <Legend />
      {selected && <ConceptDetail id={selected} scores={scores} unlocked={unlocked} />}
    </div>
  );
}

function Legend() {
  const items: ConceptState[] = ["nao-pronto", "em-desenvolvimento", "apto", "bloqueado", "em-breve"];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400" aria-label="Legenda">
      {items.map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-sm border"
            style={{ background: STYLE[s].fill, borderColor: STYLE[s].stroke, borderStyle: STYLE[s].dash ? "dashed" : "solid" }}
          />
          {STATE_LABEL[s]}
          {s === "nao-pronto" && " (< 50)"}
          {s === "em-desenvolvimento" && " (50–79)"}
          {s === "apto" && " (≥ 80)"}
        </li>
      ))}
      <li className="text-slate-500">· Clique num conceito para ver detalhes</li>
    </ul>
  );
}

function ConceptDetail({ id, scores, unlocked }: { id: ConceptId; scores: Scores; unlocked: ReadonlySet<ConceptId> }) {
  const concept = getConcept(id);
  const state = conceptState(id, scores, unlocked);
  const missing = missingPrerequisites(id, scores);
  return (
    <div className="rounded-md border border-slate-700 bg-slate-900/60 px-3 py-2 text-sm" aria-live="polite">
      <strong>{displayLabel(concept)}</strong> — {STATE_LABEL[state]}
      {state !== "em-breve" && <span className="text-slate-400"> · {scores[id]}/100</span>}
      {state === "em-breve" && <p className="text-slate-400">Este conceito faz parte do caminho completo e entra numa próxima versão.</p>}
      {state === "bloqueado" && missing.length > 0 && (
        <p className="text-slate-400">
          Para liberar, cada pré-requisito precisa de pelo menos {UNLOCK_THRESHOLD}:{" "}
          {missing.map((m) => `${displayLabel(getConcept(m.id))}: ${m.score}/${UNLOCK_THRESHOLD}`).join(", ")}.
        </p>
      )}
      {id === "git-init-clone" && (
        <p className="text-slate-400">Nesta versão, só o git init é ensinado; o git clone entra junto com o repositório remoto.</p>
      )}
    </div>
  );
}
