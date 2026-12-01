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
          text: `Nasceu o commit ${effect.id} na branch ${effect.branch}, com o que estava na staging area.`,
          error: false,
        };
      case "branchCreate":
        return {
          command: cmd,
          text: `A branch ${effect.name} foi criada como um ponteiro para ${effect.commitId ?? "o início do histórico"}.${cmd.startsWith("git switch -c") ? " O HEAD também mudou para essa nova branch." : " Você continua na branch atual."}`,
          error: false,
        };
      case "branchSwitch":
        return { command: cmd, text: `O HEAD mudou de ${effect.from} para ${effect.to}. Os commits e arquivos refletem essa branch.`, error: false };
      case "file":
        return { command: cmd, text: `${effect.path} mudou no diretório de trabalho. O Git percebe, mas ainda não guardou nada.`, error: false };
      case "clear":
        return { command: cmd, text: "A tela do terminal foi limpa. O repositório não mudou.", error: false };
    }
  }
  if (/^git (status|log)\b/.test(cmd)) {
    return { command: cmd, text: "Nada mudou: esse comando só mostra informações sobre o repositório.", error: false };
  }
  if (/^git branch$/.test(cmd)) {
    return { command: cmd, text: "Nada mudou: lista as branches. O * marca a branch em que o HEAD está.", error: false };
  }
  if (/^git add\b/.test(cmd)) {
    return { command: cmd, text: "Nada mudou: esses arquivos já estavam preparados nesta versão.", error: false };
  }
  return { command: cmd, text: "O repositório não mudou.", error: false };
}
