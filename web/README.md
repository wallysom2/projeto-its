# ITS de Git — aplicação web

MVP do Sistema Tutor Inteligente de Git (Next.js 16 + TypeScript + Tailwind), executado
inteiramente no navegador. Pré-projeto e specs em [`../docs`](../docs).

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
| `src/content/` | Explicações dos conceitos e as 34 atividades (múltipla escolha e terminal) | 04 |
| `src/tutor/` | Avaliação, dicas, seleção da próxima atividade e sugestão de revisão | 04 |
| `src/components/` | Interface: grafo, painel do tutor, terminal e visualização do repositório | 01–04 |
| `src/app/` | Página do Next.js que monta o `TutorApp` | — |

A lógica de domínio, o simulador, o tutor e o reducer da tela são funções puras, sem dependência de React ou do
Next.js, e por isso são testados isoladamente.
