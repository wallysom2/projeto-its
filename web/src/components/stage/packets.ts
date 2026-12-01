// Motor das bolinhas do palco (spec 06). Técnica inspirada no renderer do projeto
// andrentfs/kubernetes-visual (MIT): pacotes em velocidade constante sobre um caminho SVG
// (getPointAtLength num laço de requestAnimationFrame), linha que se desenha, chegada com
// anel e "health check" que vai vazado e volta preenchido. Implementação própria.
import type { Flight, StagePlan, Tag } from "./stageModel";

const NS = "http://www.w3.org/2000/svg";
const SPEED = { move: 260, probe: 320, fail: 240 }; // px/s
const STAGGER = 0.14; // s entre bolinhas
const DRAW = 0.38; // s para a linha se desenhar
const HOLD = { probe: 0.22, fail: 0.45 }; // s parada no destino
const TAG_MS = 1900;

interface Packet {
  flight: Flight;
  path: SVGPathElement;
  length: number;
  el: SVGGElement;
  /** Distância percorrida no trecho atual. */
  d: number;
  delay: number;
  back: boolean;
  hold: number;
  done: boolean;
}

const center = (r: DOMRect, host: DOMRect) => ({ x: r.left - host.left + r.width / 2, y: r.top - host.top + r.height / 2 });

/** Curva suave entre dois pontos, saindo e chegando na direção do movimento. */
function curve(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const k = dx / 2;
    return `M ${a.x} ${a.y} C ${a.x + k} ${a.y}, ${b.x - k} ${b.y}, ${b.x} ${b.y}`;
  }
  const k = dy / 2;
  return `M ${a.x} ${a.y} C ${a.x} ${a.y + k}, ${b.x} ${b.y - k}, ${b.x} ${b.y}`;
}

export class PacketLayer {
  private packets: Packet[] = [];
  private raf = 0;
  private last = 0;
  private timers: number[] = [];
  /** O palco está visível na tela? A animação pausa quando sai (spec 06). */
  private visible = true;
  private observer: IntersectionObserver | null = null;

  constructor(
    private host: HTMLElement,
    private svg: SVGSVGElement,
    private tagLayer: HTMLElement,
  ) {
    if (typeof IntersectionObserver !== "undefined") {
      this.observer = new IntersectionObserver((entries) => {
        this.visible = entries[entries.length - 1].isIntersecting;
        this.last = performance.now(); // ao voltar, não "pula" o tempo em que ficou fora
      });
      this.observer.observe(host);
    }
  }

  /** Para tudo e solta o observador (ao desmontar o palco). */
  destroy() {
    this.stop();
    this.observer?.disconnect();
    this.observer = null;
  }

  private find(k: string): Element | null {
    return this.host.querySelector(`[data-k="${CSS.escape(k)}"]`);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.packets = [];
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    this.svg.replaceChildren();
    this.tagLayer.replaceChildren();
  }

  play(plan: StagePlan, reduced: boolean) {
    this.stop();
    const hostRect = this.host.getBoundingClientRect();
    this.svg.setAttribute("width", String(hostRect.width));
    this.svg.setAttribute("height", String(hostRect.height));
    const links = document.createElementNS(NS, "g");
    const dots = document.createElementNS(NS, "g");
    this.svg.append(links, dots);

    plan.flights.forEach((flight, i) => {
      const from = this.find(flight.from);
      const to = this.find(flight.to);
      if (!from || !to) return; // alvo fora da tela: omite sem erro
      const d = curve(center(from.getBoundingClientRect(), hostRect), center(to.getBoundingClientRect(), hostRect));
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      path.setAttribute("class", `stage-link stage-link--${flight.kind}`);
      links.append(path);
      const length = path.getTotalLength();
      if (!reduced) {
        // a linha "se desenha" antes das bolinhas
        path.style.strokeDasharray = `${length}`;
        path.style.strokeDashoffset = `${length}`;
        path.getBoundingClientRect();
        path.style.transition = `stroke-dashoffset ${DRAW}s cubic-bezier(.4,0,.2,1) ${i * STAGGER * 0.6}s`;
        path.style.strokeDashoffset = "0";
      }
      const el = this.dot(flight.kind);
      dots.append(el);
      const packet: Packet = { flight, path, length, el, d: 0, delay: DRAW + i * STAGGER, back: false, hold: 0, done: false };
      if (reduced) {
        // sem movimento: a bolinha fica parada no meio do caminho por um instante
        const pt = path.getPointAtLength(length * (flight.kind === "move" ? 0.6 : 0.85));
        el.setAttribute("transform", `translate(${pt.x},${pt.y})`);
      } else {
        el.style.opacity = "0";
        this.packets.push(packet);
      }
    });

    plan.pulses.forEach((k) => {
      const node = this.find(k);
      if (node && !reduced) node.animate([{ transform: "scale(.94)", opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
    if (plan.failed && !reduced) {
      const col = this.find(`col:${plan.failed}`);
      col?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }], {
        duration: 320,
        delay: 650,
        easing: "ease-in-out",
      });
    }
    plan.tags.forEach((tag, i) => this.tag(tag, hostRect, reduced ? 0 : 300 + i * 90));

    if (reduced) {
      this.timers.push(window.setTimeout(() => this.svg.replaceChildren(), 1400));
      return;
    }
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private dot(kind: Flight["kind"]): SVGGElement {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", `stage-dot stage-dot--${kind}`);
    g.innerHTML =
      kind === "fail"
        ? '<circle r="6.5"/><path d="M-2.6-2.6l5.2 5.2M2.6-2.6l-5.2 5.2" class="stage-dot-x"/>'
        : '<circle r="5.5"/>';
    return g;
  }

  private burst(x: number, y: number, kind: "ok" | "fail") {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", `stage-burst stage-burst--${kind}`);
    g.setAttribute("transform", `translate(${x},${y})`);
    g.innerHTML = kind === "fail" ? '<circle r="7"/><path d="M-3.6-3.6l7.2 7.2M3.6-3.6l-7.2 7.2"/>' : '<circle r="6"/>';
    this.svg.append(g);
    this.timers.push(window.setTimeout(() => g.remove(), 900));
  }

  private tag(tag: Tag, hostRect: DOMRect, delay: number) {
    const node = this.find(tag.target);
    if (!node) return;
    const r = node.getBoundingClientRect();
    const el = document.createElement("span");
    el.className = `stage-tag stage-tag--${tag.tone}`;
    el.textContent = tag.text;
    el.style.left = `${r.left - hostRect.left + r.width / 2}px`;
    // Commits: abaixo do cartão, para não cobrir o título da coluna.
    // Colunas: no pé da área, para não cobrir os arquivos nem os chips do topo.
    const offset = tag.target.startsWith("col:") ? r.height - 4 : tag.target.startsWith("repo:") || tag.target.startsWith("remote:") ? r.height + 22 : 0;
    el.style.top = `${r.top - hostRect.top + offset}px`;
    el.style.animationDelay = `${delay}ms`;
    this.tagLayer.append(el);
    this.timers.push(window.setTimeout(() => el.remove(), TAG_MS + delay));
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.raf = requestAnimationFrame(this.tick);
    if (document.hidden || !this.visible) return;

    let alive = 0;
    for (const p of this.packets) {
      if (p.done) continue;
      alive++;
      if (p.delay > 0) {
        p.delay -= dt;
        if (p.delay <= 0) p.el.style.opacity = "1";
        else continue;
      }
      if (p.hold > 0) {
        p.hold -= dt;
        if (p.hold > 0) continue;
        if (p.flight.kind === "fail") {
          const end = p.path.getPointAtLength(p.length);
          this.burst(end.x, end.y, "fail");
          p.el.remove();
          p.done = true;
          continue;
        }
        p.back = true; // probe volta preenchida
        p.el.classList.add("is-back");
      }
      p.d += SPEED[p.flight.kind] * dt;
      if (p.d >= p.length) {
        p.d = p.length;
        if (!p.back && (p.flight.kind === "probe" || p.flight.kind === "fail")) {
          p.hold = HOLD[p.flight.kind];
          if (!p.back && p.flight.kind === "probe") {
            p.d = 0; // o trecho de volta recomeça do destino
            const end = p.path.getPointAtLength(p.length);
            p.el.setAttribute("transform", `translate(${end.x},${end.y})`);
          }
          continue;
        }
        const at = p.path.getPointAtLength(p.back ? 0 : p.length);
        this.burst(at.x, at.y, "ok");
        p.el.remove();
        p.done = true;
        continue;
      }
      const pt = p.path.getPointAtLength(p.back ? p.length - p.d : p.d);
      p.el.setAttribute("transform", `translate(${pt.x},${pt.y})`);
    }

    if (alive === 0) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      // as linhas somem depois que todas as bolinhas chegam
      this.svg.querySelectorAll(".stage-link").forEach((l) => l.classList.add("is-gone"));
      this.timers.push(window.setTimeout(() => this.svg.querySelectorAll(".stage-link").forEach((l) => l.remove()), 500));
    }
  };
}
