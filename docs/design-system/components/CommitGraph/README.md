# CommitGraph

O grafo de commits animado: a peça central do Ramo, que mostra cada comando como uma transformação visível do histórico.

**Anatomia**
- **Nó** (círculo cheio): um commit, na cor da faixa da branch em que nasceu. Commit de merge é 1px maior.
- **Aresta**: liga o commit ao pai. Na mesma faixa é reta; entre faixas é uma curva suave. No merge, a segunda aresta usa a cor da branch integrada.
- **Ref** (pílula): o nome da branch, acima do commit para onde ela aponta. A ref do HEAD é preenchida e leva `◂ HEAD`.
- **Anel tracejado**: o commit em que o HEAD está.
- **Trilho** pontilhado: a faixa de cada branch, para o olho seguir a linha.

**Movimento** (`duration-move`, 420ms): o nó novo surge com um leve salto, a aresta é desenhada do pai até o filho e a ref desliza até o novo commit. Isso ensina que a branch é um ponteiro que se move, e não uma cópia. Com `prefers-reduced-motion`, tudo muda sem animação.

**Uso**
```js
const g = Ramo.graph(el, { seed: ['git commit -m "Primeira versão"'] });
const r = g.run('git switch -c feature/login'); // { ok, out[], explain | hint }
```
Sempre mostre `r.explain` em uma `.rm-caption` logo abaixo do grafo: a imagem complementa a explicação, nunca a substitui. Um comando por vez (carga cognitiva): libere o próximo chip só depois que o anterior rodar.

**Não faça**: mais de 5 faixas na mesma tela; esconder o rótulo da branch (a cor nunca é a única pista).
