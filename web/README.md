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
| `src/app/` | Interface (por enquanto só o esqueleto da tela) | 04 |

A lógica de domínio e o simulador são funções puras, sem dependência de React ou do
Next.js, e por isso são testados isoladamente.
