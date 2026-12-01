import { SESSION_MINUTES } from "@/tutor/session";

interface Props {
  context: string;
  /** Minutos desde o início da sessão (null antes de o relógio começar no navegador). */
  minutes: number | null;
  onHome: () => void;
  onEnd?: () => void;
  pomodoroEnabled: boolean;
  onTogglePomodoro: () => void;
}

/** Cabeçalho comum das telas: marca, contexto, relógio da sessão e "Encerrar". */
export function AppHeader({ context, minutes, onHome, onEnd, pomodoroEnabled, onTogglePomodoro }: Props) {
  const elapsed = Math.min(minutes ?? 0, SESSION_MINUTES);
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-6 py-3.5 sm:px-10">
      <div className="flex items-baseline gap-3">
        <button
          type="button"
          className="font-display cursor-pointer border-0 bg-transparent p-0 text-2xl font-bold tracking-[-0.03em] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          onClick={onHome}
          aria-label="Ramo — ir para a página inicial"
        >
          Ramo
        </button>
        <span className="text-[13px] text-ink-muted">{context}</span>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          className="rm-btn rm-btn--ghost text-xs"
          onClick={onTogglePomodoro}
          aria-pressed={pomodoroEnabled}
          title="Conta o tempo da sessão e lembra de uma pausa aos 25 minutos. Desativado, o tempo não é contado."
        >
          {pomodoroEnabled ? "Pomodoro: ativado" : "Pomodoro: desativado"}
        </button>
        {pomodoroEnabled && (
          <>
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
          </>
        )}
        {onEnd && (
          <button type="button" className="rm-btn rm-btn--ghost" onClick={onEnd}>
            Encerrar
          </button>
        )}
      </div>
    </header>
  );
}
