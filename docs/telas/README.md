# Telas da sessão

Protótipo visual do fluxo principal de uma sessão de 25 minutos, desenhado com o design system [Ramo](../design-system/README.md). Abra `index.html` no navegador; os botões principais levam de uma tela à outra.

| Ordem | Arquivo | Tela | Momento do ciclo pedagógico |
|---:|---|---|---|
| 1 | `index.html` | Início e mapa | Diagnosticar: mapa de conceitos, próximo passo recomendado e o motivo |
| 2 | `conceito.html` | Apresentação do conceito | Propor: o comando, o que muda e o que não muda, grafo antes e depois |
| 3 | `pratica.html` | Prática | Observar e dar feedback: terminal, grafo, feedback parcial, dicas graduais |
| 4 | `revisao.html` | Revisão de pré-requisito | Revisar: aparece após erros repetidos, explica por que o estudante está ali |
| 5 | `resumo.html` | Fim da sessão | Mudança no domínio, conceito liberado, reflexão, próxima sessão |

São telas estáticas, só no tema claro: os componentes interativos de verdade (grafo animado, terminal, áreas do Git) estão em `docs/design-system/components/`. Números, nomes de branch e o projeto "loja-online" são exemplos que seguem a regra de pontuação do briefing.
