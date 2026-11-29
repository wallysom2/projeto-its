# Terminal

Terminal simulado onde o estudante escreve o comando; cada linha tem um tipo visual e o grafo ao lado responde.

Escuro nos dois temas (`term-bg`), como um terminal real, para o estudante reconhecer o ambiente que vai usar fora do tutor.

| Tipo de linha | Token | Quando |
|---|---|---|
| `cmd` | `term-prompt` no `$` | o que o estudante digitou |
| `out` | `term-ink` | saída do Git, em inglês como no Git real |
| `muted` | `term-muted` | comentário ou explicação do tutor (`# ...`) |
| `error` | `term-error` | erro do Git |
| `hint` | `term-hint`, prefixo `dica ›` | apoio do tutor logo após um erro |

O título da barra mostra a pasta e a branch atual, como um prompt real: `~/meu-projeto (main)`. ↑ e ↓ navegam no histórico.

```js
Ramo.terminal(el, { onCommand: cmd => grafo.run(cmd), onResult: (cmd, r) => {...} });
```
A saída do Git fica em inglês (é o que o estudante verá de verdade); as explicações e dicas do tutor ficam em português.
