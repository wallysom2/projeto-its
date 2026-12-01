# ITS de Git — aplicação web

MVP do Sistema Tutor Inteligente de Git (Next.js 16 + TypeScript + Tailwind), executado
inteiramente no navegador. Pré-projeto e specs em [`../docs`](../docs).

O visual segue o design system **Ramo** (`../docs/design-system`) e as cinco telas da sessão
(`../docs/telas`): início e mapa, apresentação do conceito, prática, revisão e resumo.

## Comandos

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # testes do domínio e do simulador (Vitest)
npm run lint
npm run build
```

## Estrutura

| Pasta | Conteúdo | Spec |
|---|---|---|
| `src/domain/concepts.ts` | Os 18 conceitos, pré-requisitos e verificação de ciclos | 01 |
| `src/domain/progress.ts` | Liberação de conceitos e estados do grafo | 01 |
| `src/domain/studentModel.ts` | Pontuação 0–100 por conceito e explicação das mudanças | 02 |
| `src/simulator/` | Repositório em memória e interpretador dos comandos | 03 |
| `src/content/` | Explicações, apresentações dos conceitos e as 34 atividades | 04, 05 |
| `src/tutor/` | Blocos de exercícios, avaliação, dicas, revisão e resumo da sessão | 04, 05 |
| `src/components/screens/` | As cinco telas da sessão | 05 |
| `src/components/ramo/` | Componentes do Ramo em React: mapa, áreas do Git, terminal, feedback, dicas, medidor | 05 |
| `src/components/appState.ts` | Reducer das telas e transições | 05 |
| `src/components/stage/` | Palco animado: plano de cada comando, bolinhas, chips de estado e "O que mudou" | 06 |
| `src/styles/` | Cópia dos tokens e do CSS dos componentes do Ramo (fonte: `docs/design-system`) | — |
| `src/app/` | Página do Next.js, fontes e estilos globais | — |

A lógica de domínio, o simulador, o tutor e o reducer da tela são funções puras, sem dependência de React ou do
Next.js, e por isso são testados isoladamente.
