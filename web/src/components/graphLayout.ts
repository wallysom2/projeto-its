// Layout do grafo de conceitos: colunas pela profundidade (maior cadeia de pré-requisitos),
// da esquerda para a direita, para que toda seta aponte para a direita.
import { CONCEPTS, type ConceptId, getConcept } from "@/domain/concepts";

export const NODE_W = 116;
export const NODE_H = 50;
const COL_W = 132;
const ROW_H = 64;
const PAD = 12;

export interface NodeBox {
  id: ConceptId;
  x: number;
  y: number;
  lines: string[];
}

export interface Edge {
  from: ConceptId;
  to: ConceptId;
  d: string;
}

/** Rótulos mais curtos só para caber nos nós do grafo. */
const GRAPH_LABEL: Partial<Record<ConceptId, string>> = {
  versionamento: "Versionamento",
  "git-init-clone": "git init",
  "sincronizacao-remoto": "git push e pull",
};

export function depthOf(id: ConceptId, memo = new Map<ConceptId, number>()): number {
  const cached = memo.get(id);
  if (cached !== undefined) return cached;
  const prereqs = getConcept(id).prerequisites;
  const depth = prereqs.length === 0 ? 0 : 1 + Math.max(...prereqs.map((p) => depthOf(p, memo)));
  memo.set(id, depth);
  return depth;
}

/** Quebra rótulos longos em duas linhas, no espaço mais próximo do meio. */
export function wrapLabel(text: string, max = 15): string[] {
  if (text.length <= max || !text.includes(" ")) return [text];
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  }
  return [text.slice(0, best), text.slice(best + 1)];
}

function computeLayout() {
  const memo = new Map<ConceptId, number>();
  const columns = new Map<number, ConceptId[]>();
  for (const c of CONCEPTS) {
    const d = depthOf(c.id, memo);
    columns.set(d, [...(columns.get(d) ?? []), c.id]);
  }
  const maxRows = Math.max(...[...columns.values()].map((col) => col.length));
  const height = PAD * 2 + (maxRows - 1) * ROW_H + NODE_H;
  const width = PAD * 2 + (columns.size - 1) * COL_W + NODE_W;

  const nodes = new Map<ConceptId, NodeBox>();
  for (const [depth, ids] of columns) {
    ids.forEach((id, row) => {
      const offset = (row - (ids.length - 1) / 2) * ROW_H;
      const concept = getConcept(id);
      nodes.set(id, {
        id,
        x: PAD + depth * COL_W,
        y: height / 2 + offset - NODE_H / 2,
        lines: wrapLabel(GRAPH_LABEL[id] ?? concept.label),
      });
    });
  }

  const edges: Edge[] = [];
  for (const c of CONCEPTS) {
    const to = nodes.get(c.id)!;
    for (const p of c.prerequisites) {
      const from = nodes.get(p)!;
      const x1 = from.x + NODE_W;
      const y1 = from.y + NODE_H / 2;
      const x2 = to.x;
      const y2 = to.y + NODE_H / 2;
      const mx = (x1 + x2) / 2;
      edges.push({ from: p, to: c.id, d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2 - 4} ${y2}` });
    }
  }
  return { nodes, edges, width, height };
}

export const GRAPH_LAYOUT = computeLayout();
