// Layout do grafo de conceitos: colunas pela profundidade (maior cadeia de pré-requisitos),
// da esquerda para a direita, para que toda seta aponte para a direita.
import { CONCEPTS, type ConceptId, getConcept } from "@/domain/concepts";

// Medidas do ConceptMap do Ramo (docs/design-system/components/ConceptMap).
export const NODE_H = 44;
const NODE_MIN_W = 112;
const COL_GAP = 52;
const ROW_H = 72;
const PAD = 8;

export interface NodeBox {
  id: ConceptId;
  x: number;
  y: number;
  width: number;
  label: string;
  /** Nomes de comando (git ...) usam a fonte mono, como no protótipo. */
  mono: boolean;
}

export interface Edge {
  from: ConceptId;
  to: ConceptId;
  d: string;
}

/** Rótulos curtos, numa linha só, para os nós do mapa. */
const GRAPH_LABEL: Partial<Record<ConceptId, string>> = {
  versionamento: "Versionamento",
  historico: "Histórico",
  "git-init-clone": "git init",
  "sincronizacao-remoto": "git push e pull",
};

export function graphLabel(id: ConceptId): string {
  return GRAPH_LABEL[id] ?? getConcept(id).label;
}

/** Largura estimada do nó para o rótulo caber numa linha (13px sans ou 12px mono, padding 14). */
export function nodeWidth(label: string, mono: boolean): number {
  const charWidth = mono ? 7.3 : 7.1;
  return Math.max(NODE_MIN_W, Math.ceil(label.length * charWidth) + 30);
}

export function depthOf(id: ConceptId, memo = new Map<ConceptId, number>()): number {
  const cached = memo.get(id);
  if (cached !== undefined) return cached;
  const prereqs = getConcept(id).prerequisites;
  const depth = prereqs.length === 0 ? 0 : 1 + Math.max(...prereqs.map((p) => depthOf(p, memo)));
  memo.set(id, depth);
  return depth;
}

/** `a` é pré-requisito (direto ou indireto) de `b`? */
export function isAncestor(a: ConceptId, b: ConceptId): boolean {
  const prereqs = getConcept(b).prerequisites;
  return prereqs.includes(a) || prereqs.some((p) => isAncestor(a, p));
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
  const columns: ConceptId[][] = depths.map(() => []);
  for (const id of ordered) columns[columnOf.get(depthOf(id, memo))!].push(id);

  const boxes = new Map<ConceptId, { label: string; mono: boolean; width: number }>();
  for (const id of ordered) {
    const label = graphLabel(id);
    const mono = label.startsWith("git ");
    boxes.set(id, { label, mono, width: nodeWidth(label, mono) });
  }

  // Cada coluna tem a largura do seu nó mais largo; os nós ficam alinhados à esquerda.
  const colX: number[] = [];
  let x = PAD;
  for (const col of columns) {
    colX.push(x);
    x += Math.max(...col.map((id) => boxes.get(id)!.width)) + COL_GAP;
  }
  const width = x - COL_GAP + PAD;
  const maxRows = Math.max(1, ...columns.map((col) => col.length));
  const height = PAD * 2 + (maxRows - 1) * ROW_H + NODE_H;

  // Coluna a coluna, cada nó fica perto da altura média dos seus pré-requisitos
  // (baricentro), para as curvas não se cruzarem à toa.
  const nodes = new Map<ConceptId, NodeBox>();
  columns.forEach((col, c) => {
    const bary = (id: ConceptId) => {
      const ys = getConcept(id).prerequisites.map((p) => nodes.get(p)?.y).filter((y): y is number => y !== undefined);
      return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : Number.POSITIVE_INFINITY;
    };
    const sorted = c === 0 ? col : [...col].sort((a, b) => bary(a) - bary(b));
    sorted.forEach((id, row) => {
      const offset = (row - (sorted.length - 1) / 2) * ROW_H;
      nodes.set(id, { id, x: colX[c], y: height / 2 + offset - NODE_H / 2, ...boxes.get(id)! });
    });
  });

  // Curvas com tangente horizontal, da borda direita do pré-requisito à esquerda do dependente.
  const edges: Edge[] = [];
  for (const id of ordered) {
    const to = nodes.get(id)!;
    const shownPrereqs = getConcept(id).prerequisites.filter((p) => nodes.has(p));
    for (const p of shownPrereqs) {
      const from = nodes.get(p)!;
      // Redução transitiva: se outro pré-requisito visível já depende de p, a ligação
      // p → id é coberta pelo caminho p → … → id e não é desenhada.
      if (shownPrereqs.some((q) => q !== p && isAncestor(p, q))) continue;
      const x1 = from.x + from.width;
      const y1 = from.y + NODE_H / 2;
      const x2 = to.x;
      const y2 = to.y + NODE_H / 2;
      const k = Math.max(30, (x2 - x1) / 2);
      edges.push({ from: p, to: id, d: `M ${x1} ${y1} C ${x1 + k} ${y1}, ${x2 - k} ${y2}, ${x2} ${y2}` });
    }
  }
  return { nodes, edges, width, height };
}

export const GRAPH_LAYOUT = layoutConcepts(CONCEPTS.map((c) => c.id));

const dependentsOf = (id: ConceptId) => CONCEPTS.filter((c) => c.prerequisites.includes(id)).map((c) => c.id);

/**
 * Vizinhança do conceito atual para o mapa (Ramo: 5 a 8 nós), como no protótipo: os
 * pré-requisitos diretos, os dependentes, os pré-requisitos dos pré-requisitos e os
 * "irmãos" (outros conceitos que dependem dos mesmos pré-requisitos), nessa prioridade.
 * Se ficar com menos de 5, segue para a direita pelos dependentes.
 */
export function neighborhood(id: ConceptId, min = 5, max = 8): ConceptId[] {
  const set: ConceptId[] = [id];
  const add = (n: ConceptId) => {
    if (!set.includes(n) && set.length < max) set.push(n);
  };
  const prereqs = getConcept(id).prerequisites;
  prereqs.forEach(add);
  dependentsOf(id).forEach(add);
  prereqs.flatMap((p) => getConcept(p).prerequisites).forEach(add);
  prereqs.flatMap(dependentsOf).forEach(add);
  let frontier = dependentsOf(id);
  while (set.length < min && frontier.length) {
    const next = frontier.flatMap(dependentsOf);
    next.forEach(add);
    frontier = next;
  }
  return set;
}
