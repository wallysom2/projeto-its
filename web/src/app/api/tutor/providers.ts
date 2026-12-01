/**
 * Provedores de IA do chat tutor (spec 07). A rota monta o prompt e valida o contexto;
 * aqui fica só o que muda de um provedor para outro: formato da requisição, autenticação,
 * leitura da resposta e tradução dos erros para mensagens ao estudante.
 */

export type TutorProvider = "openai" | "gemini";

export type ChatRole = "user" | "model";

export interface ChatMessage {
  role: ChatRole;
  text: string;
}

export interface TutorPrompt {
  system: string;
  history: ChatMessage[];
  message: string;
}

export type ProviderResult = { ok: true; reply: string } | { ok: false; error: string; status: number };

export interface ProviderConfig {
  provider: TutorProvider;
  apiKey: string;
}

export const DEFAULT_PROVIDER: TutorProvider = "openai";
export const DEFAULT_OPENAI_MODEL = "gpt-6-luna";
export const DEFAULT_OPENAI_REASONING_EFFORT = "low";
export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

/** Cobre o raciocínio interno do modelo da OpenAI, que consome o mesmo limite da resposta. */
const OPENAI_MAX_OUTPUT_TOKENS = 2000;
const GEMINI_MAX_OUTPUT_TOKENS = 800;

const KEY_VARIABLE: Record<TutorProvider, string> = {
  openai: "OPENAI_API_KEY",
  gemini: "GEMINI_API_KEY",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function failure(error: string, status: number): ProviderResult {
  return { ok: false, error, status };
}

/** Lê `TUTOR_PROVIDER` e a chave correspondente; devolve um erro de configuração explícito. */
export function resolveProvider(env: NodeJS.ProcessEnv = process.env): ProviderConfig | { error: string } {
  const raw = (env.TUTOR_PROVIDER ?? "").trim().toLowerCase() || DEFAULT_PROVIDER;
  if (raw !== "openai" && raw !== "gemini") {
    return { error: "TUTOR_PROVIDER deve ser openai ou gemini. Ajuste web/.env.local e reinicie o servidor." };
  }
  const variable = KEY_VARIABLE[raw];
  const apiKey = env[variable];
  if (!apiKey) return { error: `Configure ${variable} em web/.env.local e reinicie o servidor.` };
  return { provider: raw, apiKey };
}

export function callProvider(config: ProviderConfig, prompt: TutorPrompt): Promise<ProviderResult> {
  return config.provider === "openai" ? callOpenAI(config.apiKey, prompt) : callGemini(config.apiKey, prompt);
}

// --- OpenAI (Responses API) ---------------------------------------------------------------

async function callOpenAI(apiKey: string, prompt: TutorPrompt): Promise<ProviderResult> {
  const model = process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL;
  const effort = process.env.OPENAI_REASONING_EFFORT || DEFAULT_OPENAI_REASONING_EFFORT;
  let upstream: Response;
  try {
    upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        instructions: prompt.system,
        input: [
          ...prompt.history.map((item) => ({
            role: item.role === "model" ? "assistant" : "user",
            content: item.text,
          })),
          { role: "user", content: prompt.message },
        ],
        reasoning: { effort },
        max_output_tokens: OPENAI_MAX_OUTPUT_TOKENS,
        // A conversa já é reenviada a cada pergunta; não há motivo para a OpenAI guardá-la.
        store: false,
      }),
    });
  } catch {
    return failure("Não foi possível conectar à API da OpenAI. Tente novamente.", 502);
  }

  if (!upstream.ok) {
    let code: unknown;
    try {
      const body: unknown = await upstream.json();
      code = isRecord(body) && isRecord(body.error) ? body.error.code : undefined;
    } catch {
      code = undefined;
    }
    if (upstream.status === 401) {
      return failure("A chave da OpenAI é inválida. Verifique OPENAI_API_KEY.", 502);
    }
    if (upstream.status === 403 || upstream.status === 404) {
      return failure("A chave da OpenAI não tem acesso a este modelo. Verifique OPENAI_MODEL.", 502);
    }
    if (upstream.status === 429 && code === "insufficient_quota") {
      return failure("A cota de créditos da OpenAI acabou. Verifique o faturamento da conta.", 429);
    }
    if (upstream.status === 429) {
      return failure("Muitas perguntas seguidas ao tutor. Aguarde alguns segundos e tente novamente.", 429);
    }
    if (upstream.status >= 500) {
      return failure("A API da OpenAI está temporariamente indisponível. Aguarde alguns instantes e tente novamente.", 503);
    }
    return failure("A API da OpenAI não conseguiu responder. Verifique o modelo e tente novamente.", 502);
  }

  let result: unknown;
  try {
    result = await upstream.json();
  } catch {
    return failure("A API da OpenAI retornou uma resposta inválida. Tente novamente.", 502);
  }

  if (!isRecord(result) || !Array.isArray(result.output)) {
    return failure("A API da OpenAI não retornou uma resposta de texto válida.", 502);
  }

  if (
    result.status === "incomplete" &&
    isRecord(result.incomplete_details) &&
    result.incomplete_details.reason === "max_output_tokens"
  ) {
    return failure("A resposta do tutor ficou incompleta. Tente perguntar de forma mais específica.", 502);
  }

  const reply = result.output
    .filter((item): item is { type: "message"; content: unknown[] } => isRecord(item) && item.type === "message" && Array.isArray(item.content))
    .flatMap((item) => item.content)
    .filter((part): part is { type: "output_text"; text: string } => isRecord(part) && part.type === "output_text" && typeof part.text === "string")
    .map((part) => part.text)
    .join("")
    .trim();

  return { ok: true, reply };
}

// --- Gemini (Developer API) ---------------------------------------------------------------

async function callGemini(apiKey: string, prompt: TutorPrompt): Promise<ProviderResult> {
  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt.system }] },
        contents: [
          ...prompt.history.map((item) => ({ role: item.role, parts: [{ text: item.text }] })),
          { role: "user", parts: [{ text: prompt.message }] },
        ],
        generationConfig: { temperature: 0.35, maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS },
      }),
    });
  } catch {
    return failure("Não foi possível conectar à Gemini API. Tente novamente.", 502);
  }

  if (!upstream.ok) {
    if (upstream.status === 401 || upstream.status === 403) {
      return failure("A chave Gemini é inválida ou não tem permissão para este modelo.", 502);
    }
    if (upstream.status === 429) {
      return failure("A cota gratuita da Gemini API foi atingida. Aguarde e tente novamente.", 429);
    }
    if (upstream.status === 503) {
      return failure("A Gemini API está temporariamente sobrecarregada. Aguarde alguns instantes e tente novamente.", 503);
    }
    return failure("A Gemini API não conseguiu responder. Verifique o modelo e tente novamente.", 502);
  }

  let result: unknown;
  try {
    result = await upstream.json();
  } catch {
    return failure("A Gemini API retornou uma resposta inválida. Tente novamente.", 502);
  }

  if (!isRecord(result) || !Array.isArray(result.candidates)) {
    return failure("A Gemini API não retornou uma resposta de texto válida.", 502);
  }

  const candidate = result.candidates[0];
  if (!isRecord(candidate) || !isRecord(candidate.content) || !Array.isArray(candidate.content.parts)) {
    return failure("A Gemini API não retornou uma resposta de texto válida.", 502);
  }

  if (candidate.finishReason === "MAX_TOKENS") {
    return failure("A resposta do tutor ficou incompleta. Tente perguntar de forma mais específica.", 502);
  }

  const reply = candidate.content.parts
    .filter((part): part is { text: string } => isRecord(part) && typeof part.text === "string")
    .map((part) => part.text)
    .join("")
    .trim();

  return { ok: true, reply };
}
