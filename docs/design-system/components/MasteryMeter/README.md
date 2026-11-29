# MasteryMeter

A pontuação de 0 a 100 de um conceito, com os limiares do modelo do aluno marcados no trilho.

| Faixa | Estado | Cor |
|---|---|---|
| 0–49 | Não pronto | `ink-faint` (preenchimento), texto `ink-muted` |
| 50–79 | Em desenvolvimento | `warning` |
| 80–100 | Apto para avançar | `accent` |

Os marcadores em 50 e 80 ficam sempre visíveis, para o estudante ver quanto falta. O número usa `font-variant-numeric: tabular-nums` e o preenchimento anima em `duration-move`.

**Texto**: o estado é uma estimativa, não uma nota. Escreva "Apto para avançar", nunca "Aprovado". Ao mudar o valor, mostre o motivo junto (ex.: `Feedback` com "+10 · correta após uma dica").
