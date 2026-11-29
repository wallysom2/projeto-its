import type { ChoiceActivity } from "@/content/types";

interface Props {
  activity: ChoiceActivity;
  selected: string | null;
  /** Alternativa marcada como errada na última verificação. */
  wrong: string | null;
  solved: boolean;
  onSelect: (optionId: string) => void;
}

/** Alternativas de múltipla escolha, no estilo dos botões de faixa da tela de revisão. */
export function ChoiceOptions({ activity, selected, wrong, solved, onSelect }: Props) {
  return (
    <div role="radiogroup" aria-label="Alternativas" className="flex flex-col gap-2.5">
      {activity.options.map((o) => {
        const isRight = solved && o.id === activity.correctOptionId;
        const isWrong = wrong === o.id;
        const chosen = selected === o.id;
        const tone = isRight
          ? "border-success bg-success-tint"
          : isWrong
            ? "border-danger bg-danger-tint"
            : chosen
              ? "border-accent bg-accent-tint"
              : "border-line bg-surface hover:border-line-strong";
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={chosen}
            disabled={solved}
            onClick={() => onSelect(o.id)}
            className={`flex items-start gap-3 rounded-[10px] border-[1.5px] px-4 py-3 text-left text-[15px] leading-6 text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default ${tone}`}
          >
            <span className="font-mono text-[13px] font-semibold text-ink-muted">{o.id.toUpperCase()}</span>
            <span>
              {o.text}
              {isRight && <span className="sr-only"> (resposta certa)</span>}
              {isWrong && <span className="sr-only"> (resposta errada)</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
