# Ramo

Ramo é o design system do tutor inteligente de Git: elegante, minimalista e feito para o estudante **ver** cada comando acontecer. Público: pessoas de 15 a 35 anos começando em programação, sem experiência com Git, em sessões de até 25 minutos.

## Princípio: um comando, uma transformação

Toda tela responde a uma pergunta: *o que este comando mudou no repositório?* Para isso:

1. **Mostre a mudança, não só o resultado.** Um commit novo surge, a aresta é desenhada, a branch desliza. O movimento é a explicação visual (`CommitGraph`, `GitAreas`, `Worktree`).
2. **Uma coisa por vez.** Um comando liberado por vez, um cartão de conceito por tela, só a vizinhança do conceito atual no mapa (teoria da carga cognitiva).
3. **A imagem complementa o texto.** Toda transformação vem com uma legenda (`.rm-caption`) de uma ou duas frases dizendo o efeito.
4. **O estudante faz.** Chips de comando para observar, `Terminal` para praticar. Erros viram dicas, não punição (construtivismo).
5. **Ajuda em degraus.** Dica curta → um passo → exemplo resolvido (`HintLadder`, Zona de Desenvolvimento Proximal).

## Voz e texto

- Português brasileiro, frases curtas, voz ativa, "você".
- A saída do Git fica **em inglês**, como no terminal real (`Switched to branch 'main'`). Explicações e dicas do tutor ficam em português.
- Fale do efeito no repositório: "A branch nasceu apontando para o commit atual", não "Comando executado com sucesso".
- Erro diz o que aconteceu e o próximo passo: "O commit entrou na branch errada. Confira o HEAD com `git status`."
- A pontuação é estimativa, não nota: "Apto para avançar", nunca "Aprovado" ou "Reprovado".
- Sem emoji. Símbolos com função: `$` prompt, `◂ HEAD`, `✓ ~ !` no feedback, letras `U M A` de status.

## Fundamentos visuais

**Superfícies.** Fundo `bg` cinza frio, painéis `surface` com hairline `line` de 1px. Sem sombras paradas: `shadow-raised` só aparece no que está em movimento (um chip voando para a staging area). Cantos: `radius-sm` em chips e botões, `radius-md` em cartões, `radius-lg` em painéis grandes, `radius-pill` em refs.

**Cor da marca.** `accent` (verde-azulado) é a cor do **commit**: ação primária, foco, HEAD, domínio consolidado. É também a cor do repositório local e da `main`, porque o commit é o centro do Git.

**As quatro áreas** têm cores reservadas, usadas sempre com o mesmo sentido:

| Área | Token | Sentido |
|---|---|---|
| Diretório de trabalho | `area-work` | mudança ainda não preparada |
| Staging area | `area-stage` | preparado para o próximo commit |
| Repositório local | `area-repo` (= `accent`) | gravado no histórico |
| Remoto | `area-remote` | enviado para origin |

Cada uma tem um `*-tint` para fundo de coluna.

**Faixas de branch** seguem o GitFlow: `lane-main`, `lane-develop`, `lane-feature`, `lane-release`, `lane-hotfix`. A faixa sempre leva o rótulo da branch (`BranchRef`): cor nunca é a única pista.

**Estados do tutor**: `success`, `warning`, `danger` (com `*-tint`), separados do `accent`. Domínio: abaixo de 50 neutro, 50–79 `warning`, 80+ `accent`.

**Terminal**: escuro nos dois temas (`term-*`), como um terminal de verdade.

## Tipografia

- **Bricolage Grotesque** (`display`): títulos de módulo e de conceito. Tem personalidade; use pouco.
- **Instrument Sans** (`sans`): explicações e interface. Linhas de até 65 caracteres.
- **JetBrains Mono** (`mono`): tudo que o estudante digitaria ou leria no Git: comandos, hashes, branches, arquivos.

Rótulos de coluna em `label` (caixa alta, espaçamento 0.08em).

## Movimento

O movimento ensina. Cada transformação usa `duration-move` (420ms) com curva `cubic-bezier(.2,.8,.2,1)`:

| Evento | Animação |
|---|---|
| commit | o nó surge com leve salto; a aresta é desenhada do pai ao filho |
| branch, switch, merge fast-forward | a ref desliza até o novo commit; o anel do HEAD acompanha |
| git add, git commit, git push | o chip ou cartão voa da área de origem para a de destino |
| git worktree add | o cartão da nova pasta desliza para dentro |

Interface comum (hover, foco) usa `duration-fast`. Com `prefers-reduced-motion`, o estado muda direto, sem animação. Nada se move sem uma ação do estudante.

## Iconografia

O Ramo não usa um pacote de ícones. Os sinais vêm do próprio Git: círculo = commit, pílula = branch, anel tracejado = HEAD, borda tracejada = remoto, letras `U` `M` `A` de status. Não há logotipo: o nome é escrito em Bricolage Grotesque.

## Acessibilidade

- Texto com contraste de 4.5:1 sobre o fundo nos dois temas; `ink-faint` só para decoração e estados bloqueados.
- Status sempre com letra, símbolo ou rótulo, além da cor.
- Foco visível: contorno de 2px em `accent`.
- No celular, as áreas viram grade 2×2, o cartão de comando empilha e o grafo rola na horizontal dentro do próprio painel.

## Como usar

Carregue `tokens.css`, `components/bundle.css` e `components/bundle.js`. O script expõe `window.Ramo`:

```js
const g = Ramo.graph(el, { seed: ['git commit -m "Primeira versão"'] });
g.run('git switch -c feature/login');          // { ok, out, explain | hint }
const a = Ramo.areas(el); a.add('.'); a.commit('Mensagem'); a.push();
Ramo.terminal(el, { onCommand: cmd => g.run(cmd) });
```

Cada componente tem suas regras em `components/<Nome>/README.md`.

## Arquivos

| Arquivo | O que é |
|---|---|
| `tokens.json` | fonte dos tokens (cores nos dois temas, tipografia, espaçamento, raios, sombra, duração) |
| `tokens.css` | variáveis CSS geradas a partir de `tokens.json`; tema escuro por `prefers-color-scheme` ou `data-theme="dark"` |
| `components/bundle.css` | estilos dos componentes (prefixo `rm-`) |
| `components/bundle.js` | `window.Ramo`: grafo, áreas, terminal, sem dependências |
| `components/<Nome>/README.md` | regras de uso de cada componente |
| `components/<Nome>/preview.html` | exemplo vivo; abra direto no navegador |

Ao mudar `tokens.json`, gere o `tokens.css` de novo. A versão navegável deste design system também está publicada como artifact no claude.ai.
