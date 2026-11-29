# ConceptMap

O grafo de conceitos do domínio (18 conceitos, sem ciclos), mostrando ao estudante o que já domina, o que está liberado e o que ainda depende de pré-requisitos.

| Estado | Visual | Regra |
|---|---|---|
| Consolidado | preenchido `accent` | pontuação ≥ 80 |
| Em desenvolvimento | `warning-tint` com borda `warning` | 50–79 |
| Liberado | `surface` com borda `line-strong` | todos os pré-requisitos ≥ 70 |
| Bloqueado | `surface-sunk`, borda tracejada | algum pré-requisito abaixo de 70 |

O conceito atual tem borda mais grossa. Setas vão do pré-requisito para o dependente; ficam `accent` quando as duas pontas estão consolidadas. Mostre só a vizinhança do conceito atual (5–8 nós), nunca os 18 de uma vez durante a prática.
