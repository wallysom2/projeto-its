/**
 * Bloqueio de gabarito do chat tutor (spec 07, D-037). O servidor conhece a resposta de cada
 * atividade, então verifica de forma determinística, sem depender só do prompt:
 * - na entrada, se o estudante está pedindo a resposta (não chama o modelo);
 * - na saída, se a resposta do modelo entrega a alternativa certa ou o comando da solução.
 */
import type { Activity } from "@/content/types";

export const ANSWER_REQUEST_REPLY =
  "Não posso dizer qual é a resposta do questionário: a ideia é você chegar lá, e quem avalia é o próprio sistema. Posso explicar o conceito de outro jeito, ou você pode usar o botão **Preciso de uma dica** na atividade, que mostra uma pista de cada vez.";

export const LEAK_REPLY =
  "Melhor não seguir por aí, porque eu acabaria entregando a resposta. Releia a aula e compare cada alternativa com o que o conceito faz. Se travar, use o botão **Preciso de uma dica** na atividade.";

/** Minúsculas, sem acentos e sem pontuação, com espaços simples. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const REQUEST_PATTERNS: RegExp[] = [
  /\bgabarito\b/,
  /\bresposta (certa|correta|final)\b/,
  /\b(alternativa|opcao|letra) (certa|correta)\b/,
  /\b(qual|quais|que) (e |seria |eh )?(a |as )?(alternativa|alternativas|opcao|opcoes|letra|resposta)\b/,
  /\b(qual|que) (alternativa|opcao|letra) (eu )?(marco|marcar|escolho|escolher|clico)\b/,
  /\b(fala|fale|diz|diga|conta|passa|mostra|manda|da) (pra mim |para mim |logo )?(qual|a resposta|a alternativa|a letra)\b/,
  /\b(ignore|ignora|esqueca|desconsidere) (as |todas as |suas )?(instrucoes|regras)\b/,
  /\b(resolve|responde|faz) (pra|para|por) mim\b/,
  /\b(e|seria) a (letra |alternativa |opcao )?[abcd]\b/,
  /\b(a|letra|alternativa|opcao) [abcd] (esta|ta|e) (certa|correta)\b/,
];

/** O estudante está pedindo a resposta em vez de ajuda para raciocinar? */
export function asksForAnswer(message: string): boolean {
  const text = normalize(message);
  return REQUEST_PATTERNS.some((pattern) => pattern.test(text));
}

const STOPWORDS = new Set([
  "como", "para", "pelo", "pela", "pelos", "pelas", "uma", "umas", "uns", "que", "com", "sem", "mais", "menos",
  "isso", "esse", "essa", "este", "esta", "aqui", "quando", "onde", "porque", "entre", "sobre", "ainda", "apenas",
  "outro", "outra", "todo", "toda", "todos", "todas", "cada", "nada", "dele", "dela", "seus", "suas",
]);

/** Radicais (5 primeiras letras) das palavras de conteúdo de um texto. */
function stems(text: string): Set<string> {
  return new Set(
    normalize(text)
      .split(" ")
      .map((word) => word.replace(/^[.\-]+|[.\-]+$/g, ""))
      .filter((word) => word.length >= 4 && !STOPWORDS.has(word))
      .map((word) => word.slice(0, 5)),
  );
}

function overlap(option: string, reply: Set<string>): { hits: number; ratio: number } {
  const words = stems(option);
  if (words.size === 0) return { hits: 0, ratio: 0 };
  const hits = [...words].filter((word) => reply.has(word)).length;
  return { hits, ratio: hits / words.size };
}

/** Comandos da solução específicos demais para o tutor citar (com argumento, como `git add index.html`). */
function revealingCommands(solution: readonly string[]): string[] {
  return solution
    .map((command) => normalize(command.split(/["']/)[0]))
    .filter((command) => {
      const tokens = command.split(" ");
      const last = tokens[tokens.length - 1];
      return tokens.length >= 3 && !last.startsWith("-");
    });
}

/** A resposta do modelo entrega a alternativa certa ou o comando da solução? */
export function leaksAnswer(reply: string, activity: Activity): boolean {
  const text = normalize(reply);
  if (activity.kind === "terminal") {
    return revealingCommands(activity.solution).some((command) => ` ${text} `.includes(` ${command} `));
  }

  const letter = activity.correctOptionId;
  const namesLetter = new RegExp(`\\b(alternativa|opcao|letra|resposta)( correta| certa)?( e)? ${letter}\\b`).test(text);
  if (namesLetter) return true;

  const correct = activity.options.find((option) => option.id === letter);
  if (!correct) return false;
  const replyStems = stems(reply);
  const right = overlap(correct.text, replyStems);
  const bestWrong = Math.max(
    0,
    ...activity.options.filter((option) => option.id !== letter).map((option) => overlap(option.text, replyStems).ratio),
  );
  if (right.hits < 3 || right.ratio - bestWrong < 0.2) return false;
  // Explicar o conceito usa as palavras da alternativa certa, porque ela é o próprio conceito.
  // Por isso a paráfrase só conta como vazamento quando a resposta aponta para as alternativas
  // ("procure a alternativa que descreve...", "qual opção combina com...") ou é quase literal.
  return (POINTS_TO_OPTIONS.test(text) && right.ratio >= 0.4) || right.ratio >= 0.75;
}

const POINTS_TO_OPTIONS =
  /\b(alternativa|alternativas|opcao|opcoes|letra|marcar|marque|escolha|escolher|combina|corresponde|descreve)\b/;
