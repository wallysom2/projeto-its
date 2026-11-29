import { SESSION_MINUTES } from "@/tutor/session";

interface Props {
  context: string;
  /** Minutos desde o início da sessão (null antes de o relógio começar no navegador). */
  minutes: number | null;
  onEnd?: () => void;
}

/** Cabeçalho comum das telas: marca, contexto, relógio da sessão e "Encerrar". */
export function AppHeader({ context, minutes, onEnd }: Props) {
  const elapsed = Math.min(minutes ?? 0, SESSION_MINUTES);
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-6 py-3.5 sm:px-10">
      <div className="flex items-baseline gap-3">
        <span className="font-display text-2xl font-bold tracking-[-0.03em]">Ramo</span>
        <span className="text-[13px] text-ink-muted">{context}</span>
      </div>
      <div className="flex items-center gap-4">
        <span className="font-mono text-xs text-ink-muted">
          sessão · {minutes ?? 0} de {SESSION_MINUTES} min
        </span>
        <div
          className="h-1.5 w-[120px] rounded-full bg-surface-sunk"
          role="progressbar"
          aria-label="Tempo da sessão"
          aria-valuenow={elapsed}
          aria-valuemin={0}
          aria-valuemax={SESSION_MINUTES}
        >
          <div className="h-1.5 rounded-full bg-accent transition-[width] duration-700" style={{ width: `${(elapsed / SESSION_MINUTES) * 100}%` }} />
        </div>
        {onEnd && (
          <button type="button" className="rm-btn rm-btn--ghost" onClick={onEnd}>
            Encerrar
          </button>
        )}
      </div>
    </header>
  );
}
