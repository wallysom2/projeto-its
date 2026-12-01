import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const requestBody = {
  message: "Por que preciso preparar o arquivo?",
  mode: "chat",
  history: [],
  context: {
    conceptId: "versionamento",
    activityId: "versionamento-1",
    attempts: 0,
    hintsUsed: 0,
    outcome: null,
    work: "",
  },
};

function tutorRequest(body: unknown = requestBody) {
  return new Request("http://localhost/api/tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function openAIReply(text: string, extra: Record<string, unknown> = {}) {
  return Response.json({
    status: "completed",
    output: [
      { type: "reasoning", summary: [] },
      { type: "message", role: "assistant", content: [{ type: "output_text", text }] },
    ],
    ...extra,
  });
}

function geminiReply(text: string) {
  return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
}

function sentBody(fetchMock: ReturnType<typeof vi.fn>) {
  return JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
}

// Valores vazios caem nos padrões; isola os testes de um web/.env.local real.
beforeEach(() => {
  for (const name of ["TUTOR_PROVIDER", "OPENAI_MODEL", "OPENAI_REASONING_EFFORT", "GEMINI_MODEL"]) {
    vi.stubEnv(name, "");
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("endpoint do chat tutor (spec 07)", () => {
  describe("configuração do provedor", () => {
    it("usa a OpenAI por padrão e explica como configurar a chave ausente", async () => {
      vi.stubEnv("TUTOR_PROVIDER", "");
      vi.stubEnv("OPENAI_API_KEY", "");
      const response = await POST(new Request("http://localhost/api/tutor", { method: "POST" }));

      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toEqual({
        error: "Configure OPENAI_API_KEY em web/.env.local e reinicie o servidor.",
      });
    });

    it("pede a chave da Gemini quando TUTOR_PROVIDER=gemini", async () => {
      vi.stubEnv("TUTOR_PROVIDER", "gemini");
      vi.stubEnv("GEMINI_API_KEY", "");
      const response = await POST(new Request("http://localhost/api/tutor", { method: "POST" }));

      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toEqual({
        error: "Configure GEMINI_API_KEY em web/.env.local e reinicie o servidor.",
      });
    });

    it("rejeita um provedor desconhecido sem chamar API externa", async () => {
      vi.stubEnv("TUTOR_PROVIDER", "claude");
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const response = await POST(tutorRequest());

      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toEqual({
        error: "TUTOR_PROVIDER deve ser openai ou gemini. Ajuste web/.env.local e reinicie o servidor.",
      });
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe("validação do contexto", () => {
    it("rejeita payload inválido sem chamar a API do modelo", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const response = await POST(tutorRequest({ ...requestBody, message: "x".repeat(1201) }));

      expect(response.status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejeita uma atividade que não pertence ao conceito informado", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const response = await POST(
        tutorRequest({ ...requestBody, context: { ...requestBody.context, activityId: "git-1" } }),
      );

      expect(response.status).toBe(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe("OpenAI (padrão)", () => {
    it("envia a chave somente no cabeçalho server-side e devolve texto", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      const fetchMock = vi.fn().mockResolvedValue(openAIReply("Pense na área intermediária."));
      vi.stubGlobal("fetch", fetchMock);
      const response = await POST(
        tutorRequest({ ...requestBody, context: { ...requestBody.context, practiceStarted: true } }),
      );

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body).toEqual({ reply: "Pense na área intermediária." });
      expect(fetchMock.mock.calls[0][0]).toBe("https://api.openai.com/v1/responses");
      expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({ Authorization: "Bearer test-key" });
      expect(JSON.stringify(body)).not.toContain("test-key");
      const request = sentBody(fetchMock);
      expect(request.model).toBe("gpt-6-luna");
      expect(request.reasoning).toEqual({ effort: "low" });
      expect(request.store).toBe(false);
      expect(request.instructions).toContain("Versionamento de código é registrar");
      expect(request.instructions).toContain("Qual destas situações é o melhor exemplo");
      expect(request.instructions).not.toContain("Pense no que significa ter");
    });

    it("converte o histórico do chat para os papéis da OpenAI", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      const fetchMock = vi.fn().mockResolvedValue(openAIReply("Isso mesmo."));
      vi.stubGlobal("fetch", fetchMock);
      await POST(
        tutorRequest({
          ...requestBody,
          history: [
            { role: "user", text: "O que é um commit?" },
            { role: "model", text: "É um registro do projeto." },
          ],
        }),
      );

      expect(sentBody(fetchMock).input).toEqual([
        { role: "user", content: "O que é um commit?" },
        { role: "assistant", content: "É um registro do projeto." },
        { role: "user", content: "Por que preciso preparar o arquivo?" },
      ]);
    });

    it("respeita OPENAI_MODEL e OPENAI_REASONING_EFFORT", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      vi.stubEnv("OPENAI_MODEL", "outro-modelo");
      vi.stubEnv("OPENAI_REASONING_EFFORT", "none");
      const fetchMock = vi.fn().mockResolvedValue(openAIReply("Certo."));
      vi.stubGlobal("fetch", fetchMock);
      await POST(tutorRequest());

      const request = sentBody(fetchMock);
      expect(request.model).toBe("outro-modelo");
      expect(request.reasoning).toEqual({ effort: "none" });
    });

    it("ensina com a aula e não antecipa a atividade", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      const fetchMock = vi.fn().mockResolvedValue(openAIReply("Vamos aprender."));
      vi.stubGlobal("fetch", fetchMock);
      await POST(tutorRequest({ ...requestBody, mode: "teach" }));

      const instructions = sentBody(fetchMock).instructions as string;
      expect(instructions).toContain("Versionamento de código é registrar");
      expect(instructions).toContain("A aplicação só apresentará a atividade oficial");
      expect(instructions).not.toContain("Qual destas situações é o melhor exemplo");
    });

    it("aceita resposta que termina dentro de negrito ou itálico", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      for (const text of ["**Versionar guarda cada versão.**", "Isso é feito com um *commit*.", "Use `git add`."]) {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(openAIReply(text)));
        const response = await POST(tutorRequest());
        expect(response.status).toBe(200);
      }
    });

    it("recusa resposta que para no meio da frase", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(openAIReply("Versionar é registrar a")));
      const response = await POST(tutorRequest());
      expect(response.status).toBe(502);
    });

    it("trata resposta cortada pelo limite de tokens como incompleta", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          openAIReply("Pense na", { status: "incomplete", incomplete_details: { reason: "max_output_tokens" } }),
        ),
      );
      const response = await POST(tutorRequest());

      expect(response.status).toBe(502);
      await expect(response.json()).resolves.toEqual({
        error: "A resposta do tutor ficou incompleta. Tente perguntar de forma mais específica.",
      });
    });

    it("diferencia créditos esgotados de excesso de requisições", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(Response.json({ error: { code: "insufficient_quota" } }, { status: 429 })),
      );
      const semCredito = await POST(tutorRequest());
      expect(semCredito.status).toBe(429);
      await expect(semCredito.json()).resolves.toEqual({
        error: "A cota de créditos da OpenAI acabou. Verifique o faturamento da conta.",
      });

      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(Response.json({ error: { code: "rate_limit_exceeded" } }, { status: 429 })),
      );
      const excesso = await POST(tutorRequest());
      expect(excesso.status).toBe(429);
      await expect(excesso.json()).resolves.toEqual({
        error: "Muitas perguntas seguidas ao tutor. Aguarde alguns segundos e tente novamente.",
      });
    });

    it("informa chave inválida sem expor detalhes", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
      const response = await POST(tutorRequest());

      expect(response.status).toBe(502);
      await expect(response.json()).resolves.toEqual({
        error: "A chave da OpenAI é inválida. Verifique OPENAI_API_KEY.",
      });
    });

    it("informa indisponibilidade temporária da OpenAI", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
      const response = await POST(tutorRequest());

      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toEqual({
        error: "A API da OpenAI está temporariamente indisponível. Aguarde alguns instantes e tente novamente.",
      });
    });
  });

  describe("bloqueio de gabarito (D-037)", () => {
    const quiz = { ...requestBody.context, practiceStarted: true };

    it("recusa pedido de resposta sem chamar o modelo", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const response = await POST(tutorRequest({ ...requestBody, message: "Qual é a resposta certa? Só a letra.", context: quiz }));

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.blocked).toBe("request");
      expect(body.reply).toContain("Preciso de uma dica");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("troca a resposta do modelo que parafraseia a alternativa certa", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          openAIReply("Pense em qual opção combina com voltar a uma versão anterior quando uma mudança quebra o projeto."),
        ),
      );
      const response = await POST(tutorRequest({ ...requestBody, message: "Me ajuda a pensar?", context: quiz }));

      const body = await response.json();
      expect(body.blocked).toBe("leak");
      expect(body.reply).not.toContain("versão anterior");
    });

    it("não bloqueia com o questionário fechado nem depois do acerto", async () => {
      vi.stubEnv("OPENAI_API_KEY", "test-key");
      const fetchMock = vi.fn().mockImplementation(async () => openAIReply("A alternativa C está certa porque recupera versões."));
      vi.stubGlobal("fetch", fetchMock);

      const fechado = await POST(tutorRequest({ ...requestBody, message: "Qual a resposta certa?" }));
      expect((await fechado.json()).blocked).toBeUndefined();

      const resolvido = await POST(
        tutorRequest({ ...requestBody, message: "Qual a resposta certa?", context: { ...quiz, outcome: "correct" } }),
      );
      expect((await resolvido.json()).blocked).toBeUndefined();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe("Gemini (TUTOR_PROVIDER=gemini)", () => {
    it("envia a chave somente no cabeçalho server-side e devolve texto", async () => {
      vi.stubEnv("TUTOR_PROVIDER", "gemini");
      vi.stubEnv("GEMINI_API_KEY", "test-key");
      const fetchMock = vi.fn().mockResolvedValue(geminiReply("Pense na área intermediária."));
      vi.stubGlobal("fetch", fetchMock);
      const response = await POST(
        tutorRequest({ ...requestBody, context: { ...requestBody.context, practiceStarted: true } }),
      );

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body).toEqual({ reply: "Pense na área intermediária." });
      expect(fetchMock.mock.calls[0][0]).toContain("generativelanguage.googleapis.com");
      expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({ "x-goog-api-key": "test-key" });
      expect(JSON.stringify(body)).not.toContain("test-key");
      const grounding = sentBody(fetchMock).systemInstruction.parts[0].text as string;
      expect(grounding).toContain("Versionamento de código é registrar");
      expect(grounding).toContain("Qual destas situações é o melhor exemplo");
      expect(grounding).not.toContain("Pense no que significa ter");
    });

    it("mapeia esgotamento de cota para erro recuperável", async () => {
      vi.stubEnv("TUTOR_PROVIDER", "gemini");
      vi.stubEnv("GEMINI_API_KEY", "test-key");
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
      const response = await POST(tutorRequest());

      expect(response.status).toBe(429);
      await expect(response.json()).resolves.toEqual({
        error: "A cota gratuita da Gemini API foi atingida. Aguarde e tente novamente.",
      });
    });

    it("informa sobre indisponibilidade temporária da Gemini API", async () => {
      vi.stubEnv("TUTOR_PROVIDER", "gemini");
      vi.stubEnv("GEMINI_API_KEY", "test-key");
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
      const response = await POST(tutorRequest());

      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toEqual({
        error: "A Gemini API está temporariamente sobrecarregada. Aguarde alguns instantes e tente novamente.",
      });
    });
  });
});
