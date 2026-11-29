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

export interface GraphLayout {
  nodes: Map<ConceptId, NodeBox>;
  edges: Edge[];
  width: number;
  height: number;
}

/** Layout de um subconjunto de conceitos: colunas pela profundidade, setas para a direita. */
export function layoutConcepts(ids: readonly ConceptId[]): GraphLayout {
  const memo = new Map<ConceptId, number>();
  const included = new Set(ids);
  const ordered = CONCEPTS.filter((c) => included.has(c.id)).map((c) => c.id);
  const depths = [...new Set(ordered.map((id) => depthOf(id, memo)))].sort((a, b) => a - b);
  const columnOf = new Map(depths.map((d, i) => [d, i]));
  const columns = new Map<number, ConceptId[]>();
  for (const id of ordered) {
    const col = columnOf.get(depthOf(id, memo))!;
    columns.set(col, [...(columns.get(col) ?? []), id]);
  }
  const maxRows = Math.max(1, ...[...columns.values()].map((col) => col.length));
  const height = PAD * 2 + (maxRows - 1) * ROW_H + NODE_H;
  const width = PAD * 2 + (columns.size - 1) * COL_W + NODE_W;

  const nodes = new Map<ConceptId, NodeBox>();
  for (const [col, list] of columns) {
    list.forEach((id, row) => {
      const offset = (row - (list.length - 1) / 2) * ROW_H;
      nodes.set(id, {
        id,
        x: PAD + col * COL_W,
        y: height / 2 + offset - NODE_H / 2,
        lines: wrapLabel(GRAPH_LABEL[id] ?? getConcept(id).label),
      });
    });
  }

  const edges: Edge[] = [];
  for (const id of ordered) {
    const to = nodes.get(id)!;
    for (const p of getConcept(id).prerequisites) {
      const from = nodes.get(p);
      if (!from) continue;
      const x1 = from.x + NODE_W;
      const y1 = from.y + NODE_H / 2;
      const x2 = to.x;
      const y2 = to.y + NODE_H / 2;
      const mx = (x1 + x2) / 2;
      edges.push({ from: p, to: id, d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2 - 4} ${y2}` });
    }
  }
  return { nodes, edges, width, height };
}

export const GRAPH_LAYOUT = layoutConcepts(CONCEPTS.map((c) => c.id));

const dependentsOf = (id: ConceptId) => CONCEPTS.filter((c) => c.prerequisites.includes(id)).map((c) => c.id);

/**
 * Vizinhança do conceito atual para o mapa (Ramo: 5 a 8 nós). Busca em largura no grafo
 * sem direção: primeiro distância 1, depois 2 (pré-requisitos antes de dependentes), até 8
 * nós; se ficar com menos de 5, inclui a distância 3.
 */
export function neighborhood(id: ConceptId, min = 5, max = 8): ConceptId[] {
  const distance = new Map<ConceptId, number>([[id, 0]]);
  const order: ConceptId[] = [id];
  let frontier: ConceptId[] = [id];
  for (let d = 1; d <= 3 && frontier.length; d++) {
    const next: ConceptId[] = [];
    for (const node of frontier) {
      for (const n of [...getConcept(node).prerequisites, ...dependentsOf(node)]) {
        if (!distance.has(n)) {
          distance.set(n, d);
          next.push(n);
        }
      }
    }
    for (const n of next) {
      if (order.length >= max) break;
      if (d === 3 && order.length >= min) break;
      order.push(n);
    }
    frontier = next;
  }
  return order;
}
