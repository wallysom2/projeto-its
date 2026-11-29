import type { Hints } from "@/content/types";

const STEPS = ["Dica curta", "Dica com um passo", "Exemplo resolvido"] as const;

interface Props {
  hints: Hints;
  opened: number;
  /** Quanto um acerto vale agora (+15, +10, +5). */
  worth: number;
  disabled: boolean;
  onOpen: () => void;
}

/** Escada de dicas graduais (Ramo: HintLadder). */
export function HintLadder({ hints, opened, worth, disabled, onOpen }: Props) {
  return (
    <section className="rm-panel flex flex-col gap-3.5 p-5" aria-label="Dicas">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 text-base font-semibold">Dicas</h2>
        <span className="text-xs text-ink-muted">acerto agora vale +{worth}</span>
      </div>
      <ol className="rm-hints m-0 list-none p-0">
        {STEPS.map((name, i) => {
          const open = i < opened;
          return (
            <li key={name} className={`rm-hint ${open ? "rm-hint--open" : "rm-hint--locked"}`}>
              <span className="rm-hint-step">{i + 1}</span>
              <div className="rm-hint-body">
                <span className="rm-label">{name}</span>
                <p>{open ? hints[i] : "Disponível se precisar."}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <div>
        <button type="button" className="rm-btn rm-btn--lg" onClick={onOpen} disabled={disabled || opened >= STEPS.length}>
          {opened === 0 ? "Pedir uma dica" : "Preciso de mais ajuda"}
        </button>
      </div>
    </section>
  );
}
