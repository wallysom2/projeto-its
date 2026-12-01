import { afterEach, describe, expect, it, vi } from "vitest";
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

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("endpoint do chat tutor (spec 07)", () => {
  it("explica como configurar a chave quando ela está ausente", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const response = await POST(new Request("http://localhost/api/tutor", { method: "POST" }));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "Configure GEMINI_API_KEY em web/.env.local e reinicie o servidor.",
    });
  });

  it("rejeita payload inválido sem chamar a Gemini API", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(
      new Request("http://localhost/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...requestBody, message: "x".repeat(1201) }),
      }),
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envia a chave somente no cabeçalho server-side e devolve texto", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ candidates: [{ content: { parts: [{ text: "Pense na área intermediária." }] } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(
      new Request("http://localhost/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...requestBody, context: { ...requestBody.context, practiceStarted: true } }),
      }),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ reply: "Pense na área intermediária." });
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({ "x-goog-api-key": "test-key" });
    expect(JSON.stringify(body)).not.toContain("test-key");
    const request = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    const grounding = request.systemInstruction.parts[0].text as string;
    expect(grounding).toContain("O versionamento de código resolve isso guardando cada versão");
    expect(grounding).toContain("Qual destas situações é o melhor exemplo");
    expect(grounding).toContain("Achar que versionar é só guardar cópias"); // erro comum do material oficial
    expect(grounding).not.toContain("Pense no que significa ter");
  });

  it("ensina com a aula e não antecipa a atividade", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ candidates: [{ content: { parts: [{ text: "Vamos aprender." }] } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await POST(
      new Request("http://localhost/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...requestBody, mode: "teach" }),
      }),
    );

    const request = JSON.parse(fetchMock.mock.calls[0][1]?.body as string);
    const grounding = request.systemInstruction.parts[0].text as string;
    expect(grounding).toContain("O versionamento de código resolve isso guardando cada versão");
    expect(grounding).toContain("A aplicação só apresentará a atividade oficial");
    expect(grounding).not.toContain("Qual destas situações é o melhor exemplo");
  });

  it("rejeita uma atividade que não pertence ao conceito informado", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await POST(
      new Request("http://localhost/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...requestBody,
          context: { ...requestBody.context, activityId: "git-1" },
        }),
      }),
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mapeia esgotamento de cota para erro recuperável", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    const response = await POST(
      new Request("http://localhost/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      }),
    );

    expect(response.status).toBe(429);
    await expect(response.json()).resolves.toEqual({
      error: "A cota gratuita da Gemini API foi atingida. Aguarde e tente novamente.",
    });
  });

  it("informa sobre indisponibilidade temporária da Gemini API", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
    const response = await POST(
      new Request("http://localhost/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      }),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "A Gemini API está temporariamente sobrecarregada. Aguarde alguns instantes e tente novamente.",
    });
  });
});
