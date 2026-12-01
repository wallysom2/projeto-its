# ITS de Git — aplicação web

MVP do Sistema Tutor Inteligente de Git (Next.js 16 + TypeScript + Tailwind), executado
inteiramente no navegador. Pré-projeto e specs em [`../docs`](../docs).

O fluxo principal é uma conversa de aprendizagem guiada: as explicações oficiais aparecem
no chat sem depender de API externa; Gemini é chamado somente para responder dúvidas
abertas. As atividades vêm do banco do curso e as dicas são oficiais. A interface reúne
conversa, questão, terminal simulado e feedback sem abrir uma tela separada de questionário.

## Comandos

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # testes do domínio e do simulador (Vitest)
npm run lint
npm run build
```

## Chat com agente tutor

O chat usa a Gemini Developer API por uma rota server-side. Crie `web/.env.local`
(ignorado pelo Git) e configure:

```env
GEMINI_API_KEY=sua_chave_do_google_ai_studio
# Opcional: o padrão é gemini-3.8-flash
GEMINI_MODEL=gemini-3.8-flash
```

Reinicie `npm run dev` depois de criar ou alterar o arquivo. Nunca use o prefixo
`NEXT_PUBLIC_` na chave e não a compartilhe nem a inclua em commits. No plano gratuito,
evite enviar dados pessoais dos estudantes à API. O histórico do chat é mantido somente
na memória da atividade atual; as respostas do agente não alteram a pontuação. O endpoint
é destinado ao protótipo local e precisa de controles de abuso antes de uma publicação
pública.

## Estrutura

| Pasta | Conteúdo | Spec |
|---|---|---|
| `src/domain/concepts.ts` | Os 18 conceitos, pré-requisitos e verificação de ciclos | 01 |
| `src/domain/progress.ts` | Liberação de conceitos e estados do grafo | 01 |
| `src/domain/studentModel.ts` | Pontuação 0–100 por conceito e explicação das mudanças | 02 |
| `src/simulator/` | Repositório em memória e interpretador dos comandos | 03 |
| `src/content/` | Explicações, apresentações dos conceitos e as 34 atividades | 04, 05 |
| `src/tutor/` | Blocos de exercícios, avaliação, dicas, revisão e resumo da sessão | 04, 05 |
| `src/app/api/tutor/route.ts` | Endpoint server-side da conversa com Gemini | 07 |
| `src/components/ramo/TutorChat.tsx` | Chat contextual da atividade | 07 |
| `src/components/screens/` | As cinco telas da sessão | 05 |
| `src/components/ramo/` | Componentes do Ramo em React: mapa, áreas do Git, terminal, feedback, dicas, medidor | 05 |
| `src/components/appState.ts` | Reducer das telas e transições | 05 |
| `src/components/stage/` | Palco animado: plano de cada comando, bolinhas, chips de estado e "O que mudou" | 06 |
| `src/styles/` | Cópia dos tokens e do CSS dos componentes do Ramo (fonte: `docs/design-system`) | — |
| `src/app/` | Página do Next.js, fontes e estilos globais | — |

A lógica de domínio, o simulador, o tutor e o reducer da tela são funções puras, sem dependência de React ou do
Next.js, e por isso são testados isoladamente.
