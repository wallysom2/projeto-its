import { displayLabel, getConcept } from "@/domain/concepts";
import { EVENT_DELTA, EVENT_REASON, type EvidenceRecord } from "@/domain/studentModel";
import type { Evaluation } from "@/tutor/evaluate";

const TONE = {
  correct: { cls: "rm-fb--ok", mark: "✓", title: "Isso mesmo." },
  partial: { cls: "rm-fb--partial", mark: "~", title: "Quase." },
  error: { cls: "rm-fb--error", mark: "!", title: "Ainda não." },
} as const;

/** Resposta do tutor após uma verificação (Ramo: Feedback). */
export function Feedback({ evaluation, record }: { evaluation: Evaluation; record: EvidenceRecord }) {
  const tone = TONE[evaluation.outcome];
  const delta = EVENT_DELTA[record.event];
  const concept = displayLabel(getConcept(record.conceptId));
  const pending = evaluation.checks.filter((c) => !c.passed);
  return (
    <section className={`rm-fb ${tone.cls}`} role="status" aria-live="polite">
      <span className="rm-fb-mark" aria-hidden>
        {tone.mark}
      </span>
      <strong>
        {tone.title}{" "}
        <span className="rm-fb-delta">
          {delta > 0 ? `+${delta}` : delta} · {concept}
        </span>
      </strong>
      <div className="flex flex-col gap-1.5">
        {evaluation.feedback && <p>{evaluation.feedback}</p>}
        {evaluation.checks.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-sm">
            {evaluation.checks.map((c) => (
              <li key={c.description}>
                <span className="font-mono font-bold" aria-hidden>
                  {c.passed ? "✓ " : "· "}
                </span>
                <span className={c.passed ? "" : "text-ink-muted"}>
                  {c.description}
                  <span className="sr-only">{c.passed ? " (feito)" : " (falta)"}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {evaluation.outcome === "partial" && pending.length > 0 && (
          <p>Qual comando falta para cumprir o item sem ✓?</p>
        )}
        <p className="text-xs! text-ink-muted!">
          {record.before} → {record.after}: {delta === 0 ? EVENT_REASON[record.event] : `${delta > 0 ? "+" : ""}${delta} porque ${EVENT_REASON[record.event]}`}
          {record.after - record.before !== delta && " (a pontuação fica sempre entre 0 e 100)"}.
        </p>
      </div>
    </section>
  );
}
