// Legenda de cada comando (Ramo, princípio 3: toda transformação vem com uma legenda).
import type { RunResult } from "@/simulator/commands";

export interface Caption {
  command: string;
  text: string;
  error: boolean;
}

export function captionFor(command: string, result: Pick<RunResult, "effects" | "lines" | "error">): Caption {
  const cmd = command.trim();
  if (result.error) {
    const explain = result.lines.find((l) => l.kind === "explain")?.text;
    return { command: cmd, text: explain ?? "O comando não funcionou. Veja a mensagem no terminal.", error: true };
  }
  for (const effect of result.effects) {
    switch (effect.type) {
      case "init":
        return { command: cmd, text: "A pasta virou um repositório Git. Os arquivos continuam lá, ainda fora do histórico.", error: false };
      case "add":
        return {
          command: cmd,
          text:
            effect.paths.length === 1
              ? `${effect.paths[0]} foi para a staging area: vai entrar no próximo commit.`
              : `${effect.paths.join(", ")} foram para a staging area: vão entrar no próximo commit.`,
          error: false,
        };
      case "commit":
        return {
          command: cmd,
          text: `Nasceu o commit ${effect.id} com o que estava na staging area. Os arquivos continuam no diretório de trabalho.`,
          error: false,
        };
      case "file":
        return { command: cmd, text: `${effect.path} mudou no diretório de trabalho. O Git percebe, mas ainda não guardou nada.`, error: false };
      case "clear":
        return { command: cmd, text: "A tela do terminal foi limpa. O repositório não mudou.", error: false };
    }
  }
  if (/^git (status|log)\b/.test(cmd)) {
    return { command: cmd, text: "Nada mudou: esse comando só mostra informações sobre o repositório.", error: false };
  }
  if (/^git add\b/.test(cmd)) {
    return { command: cmd, text: "Nada mudou: esses arquivos já estavam preparados nesta versão.", error: false };
  }
  return { command: cmd, text: "O repositório não mudou.", error: false };
}
