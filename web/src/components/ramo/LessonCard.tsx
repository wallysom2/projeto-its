"use client";

import { CONCEPT_INTROS } from "@/content/intros";
import { getPresentation } from "@/content/presentations";
import type { ConceptId } from "@/domain/concepts";
import { LessonDemo, Syntax } from "./LessonDemo";

/** Aula oficial do conceito, em blocos: ideia, demonstração, sintaxe, muda/não muda, erro comum e reflexão. */
export function LessonCard({ conceptId }: { conceptId: ConceptId }) {
  const p = getPresentation(conceptId);
  const intro = CONCEPT_INTROS[conceptId];

  return (
    <article
      className="flex w-full max-w-[92ch] flex-col gap-5 self-start rounded-2xl border border-accent/20 bg-accent-tint px-5 py-5 sm:px-6 sm:py-6"
      aria-label="Aula oficial do tutor"
    >
      <header className="flex flex-col gap-1.5">
        <span className="rm-eyebrow text-accent!">Aula guiada · conteúdo oficial</span>
        <h2 className="m-0 font-display text-[22px] leading-7 font-[650] tracking-[-0.01em] text-ink">{p.headline}</h2>
      </header>

      {intro && (
        <section className="flex flex-col gap-1.5" aria-label="A ideia">
          <span className="rm-eyebrow">A ideia</span>
          <p className="m-0 text-[15px] leading-7 text-ink">{intro}</p>
        </section>
      )}

      <section className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4" aria-label="Demonstração">
        {p.demo ? (
          <LessonDemo conceptId={conceptId} />
        ) : p.example?.kind === "code" ? (
          <>
            <span className="rm-eyebrow">Exemplo</span>
            <pre className="m-0 overflow-x-auto rounded-[10px] border border-line bg-surface-sunk p-4 font-mono text-[13px] leading-[22px]">{p.example.content}</pre>
          </>
        ) : (
          <>
            <span className="rm-eyebrow">No dia a dia</span>
            <p className="m-0 text-[15px] leading-6 text-ink">{p.example?.content}</p>
          </>
        )}
      </section>

      {p.syntax && (
        <section className="flex flex-col gap-1.5" aria-label="Sintaxe">
          <span className="rm-eyebrow">Sintaxe</span>
          <Syntax text={p.syntax} size="md" />
        </section>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1 rounded-[10px] bg-success-tint px-4 py-3.5">
          <span className="rm-eyebrow text-success!">Muda</span>
          <span className="text-sm leading-[21px] text-ink">{p.changes}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-[10px] bg-surface-sunk px-4 py-3.5">
          <span className="rm-eyebrow">Não muda</span>
          <span className="text-sm leading-[21px] text-ink">{p.unchanged}</span>
        </div>
      </div>

      <section className="flex flex-col gap-1 rounded-[10px] border border-warning/30 bg-warning-tint px-4 py-3.5" aria-label="Erro comum">
        <span className="rm-eyebrow">Erro comum</span>
        <p className="m-0 text-sm leading-[22px] text-ink">{p.commonMistake}</p>
      </section>

      <section className="flex flex-col gap-1" aria-label="Para pensar">
        <span className="rm-eyebrow">Para pensar</span>
        <p className="m-0 text-[15px] leading-7 text-ink">{p.reflect}</p>
      </section>

      <p className="m-0 text-sm leading-6 text-ink-muted">
        Leia com calma e, se quiser, me pergunte sobre este assunto. Quando se sentir pronto, use Fazer questionário abaixo do mapa.
      </p>
    </article>
  );
}
