import { DEVELOPING_THRESHOLD, MASTERY_THRESHOLD } from "@/domain/progress";

/** Pontuação de 0 a 100 com os limiares de 50 e 80 marcados no trilho (Ramo: MasteryMeter). */
export function MasteryMeter({ label, value, compact = false }: { label: string; value: number; compact?: boolean }) {
  const level = value >= MASTERY_THRESHOLD ? "high" : value >= DEVELOPING_THRESHOLD ? "mid" : "low";
  const missing = MASTERY_THRESHOLD - value;
  return (
    <div className="rm-meter" data-level={level}>
      <div className="rm-meter-top">
        <strong className={compact ? "text-[13px]" : undefined}>{label}</strong>
        <output aria-label={`Domínio de ${label}`}>{value}</output>
      </div>
      <div
        className="rm-meter-track"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Domínio de ${label}: ${value} de 100`}
      >
        <div className="rm-meter-fill" style={{ width: `${value}%` }} />
        <div className="rm-meter-tick" style={{ left: `${DEVELOPING_THRESHOLD}%` }} aria-hidden />
        <div className="rm-meter-tick" style={{ left: `${MASTERY_THRESHOLD}%` }} aria-hidden />
      </div>
      <span className="text-xs text-ink-muted">
        {missing > 0 ? `faltam ${missing} para avançar` : "Apto para avançar"}
      </span>
    </div>
  );
}

/** Barra simples de domínio para listas (tela inicial). */
export function MasteryBar({ label, value, note }: { label: string; value: number; note?: string }) {
  const color = value >= MASTERY_THRESHOLD ? "var(--accent)" : value >= DEVELOPING_THRESHOLD ? "var(--warning)" : "var(--ink-faint)";
  return (
    <div className="flex flex-col gap-1.5">
      <div className={`flex justify-between text-sm ${note ? "text-ink-muted" : ""}`}>
        <span>
          {label}
          {note && ` · ${note}`}
        </span>
        <span className="font-mono font-semibold tabular-nums">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-surface-sunk" aria-hidden>
        <div className="h-2 rounded-full transition-[width] duration-500" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}
