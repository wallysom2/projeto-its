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
  // A pasta nova é o fato principal de "git worktree add"; a branch criada junto vem em segundo.
  const effects = [...result.effects].sort((a, b) => Number(b.type === "worktreeAdd") - Number(a.type === "worktreeAdd"));
  for (const effect of effects) {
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
      case "branchDelete":
        return { command: cmd, text: `A branch ${effect.name} foi apagada. Era só um ponteiro: os commits continuam no histórico.`, error: false };
      case "clone": {
        const n = effect.ids.length;
        return {
          command: cmd,
          text: `O projeto foi copiado de ${effect.url}: arquivos, histórico (${n} ${n === 1 ? "commit" : "commits"}) e o remoto origin já vêm configurados.`,
          error: false,
        };
      }
      case "remoteAdd":
        return { command: cmd, text: `O nome origin passou a apontar para ${effect.url}. Ainda não foi enviado nada: isso é o git push.`, error: false };
      case "push": {
        const n = effect.ids.length;
        return {
          command: cmd,
          text: `${n} ${n === 1 ? "commit foi enviado" : "commits foram enviados"} ao origin${effect.from ? "" : ", que ganhou a branch " + effect.branch}. Agora origin/${effect.branch} aponta para ${effect.to}.`,
          error: false,
        };
      }
      case "pull": {
        const n = effect.ids.length;
        if (effect.kind === "up-to-date") return { command: cmd, text: "Nada para trazer: você já tinha todos os commits do remoto.", error: false };
        if (effect.kind === "fast-forward") {
          return { command: cmd, text: `${n} ${n === 1 ? "commit veio" : "commits vieram"} do remoto e ${effect.branch} avançou em linha reta (fast-forward).`, error: false };
        }
        return { command: cmd, text: `Os commits do remoto foram trazidos e o Git juntou os dois históricos no commit de merge ${effect.id}.`, error: false };
      }
      case "merge":
        if (effect.kind === "fast-forward") {
          return { command: cmd, text: `${effect.into} só avançou até o commit de ${effect.from} (fast-forward): nenhum commit novo foi criado.`, error: false };
        }
        if (effect.kind === "up-to-date") return { command: cmd, text: "Nada mudou: a branch atual já tinha todos esses commits.", error: false };
        return {
          command: cmd,
          text: `Os históricos de ${effect.into} e ${effect.from} foram juntados no commit de merge ${effect.id}, que tem dois pais.`,
          error: false,
        };
      case "worktreeAdd":
        return {
          command: cmd,
          text: `A pasta ${effect.path} foi criada com a branch ${effect.branch}. Ela tem arquivos próprios, mas usa o mesmo histórico do projeto.`,
          error: false,
        };
      case "worktreeRemove":
        return { command: cmd, text: `A pasta ${effect.path} foi removida. A branch e os commits continuam no repositório.`, error: false };
      case "cd":
        return { command: cmd, text: `Você entrou em ${effect.to}. Os arquivos que aparecem são os dessa pasta, na branch dela.`, error: false };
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
  if (/^git merge\b/.test(cmd)) return { command: cmd, text: "Nada mudou: a branch atual já tinha todos esses commits.", error: false };
  if (/^git push\b/.test(cmd)) return { command: cmd, text: "Nada mudou: o remoto já tinha todos os seus commits.", error: false };
  if (/^git remote\b/.test(cmd)) return { command: cmd, text: "Nada mudou: esse comando só mostra o remoto configurado.", error: false };
  if (/^git worktree list\b/.test(cmd)) {
    return { command: cmd, text: "Nada mudou: lista as pastas ligadas ao repositório, cada uma com a sua branch.", error: false };
  }
  if (/^cd\b/.test(cmd)) return { command: cmd, text: "Você já está nessa pasta.", error: false };
  if (/^git add\b/.test(cmd)) {
    return { command: cmd, text: "Nada mudou: esses arquivos já estavam preparados nesta versão.", error: false };
  }
  return { command: cmd, text: "O repositório não mudou.", error: false };
}
