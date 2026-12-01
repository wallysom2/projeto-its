# Palco animado do repositório

## Prioridade e status

- **Prioridade:** P2 (melhoria do MVP)
- **Status:** rascunho para revisão do grupo (protótipo funcional na branch `feature/palco-animado`)
- **Decisões relacionadas:** D-007, D-019, D-022

## Objetivo

Fazer as áreas do Git (spec 05) funcionarem como um **palco**: cada comando mostra o caminho
que percorre, o que mudou e se a tarefa está cumprida. A inspiração vem de visualizações
didáticas em passos (como o "Kubernetes Visual"), adaptada aos tokens e às regras de
movimento do Ramo. Reforça o princípio "um comando, uma transformação" e a teoria da carga
cognitiva: o estudante vê o efeito sem precisar ler a saída do terminal.

As técnicas de movimento (pacotes em velocidade constante sobre um caminho SVG, chegada com
anel, "health check" que vai vazado e volta preenchido, linha que se desenha) vêm do projeto
[andrentfs/kubernetes-visual](https://github.com/andrentfs/kubernetes-visual) (licença MIT).
A implementação no ITS é própria, em React, com os tokens do Ramo.

## Contexto

- Vale para o palco da prática (tarefas de terminal) e para o antes e depois da apresentação.
- Usa os efeitos que o simulador já devolve (`init`, `add`, `commit`, `file`) e o comando
  digitado (para `git status`, `git log` e erros).
- Nada aqui muda a pontuação, as atividades ou o fluxo das telas.

## Jornada do usuário

1. O estudante digita um comando no terminal.
2. No palco, **bolinhas** percorrem o caminho do comando (ex.: do diretório de trabalho até a
   staging no `git add`) e o elemento que mudou ganha uma **etiqueta** curta por um instante.
3. Os **chips de estado** no topo do palco se atualizam (arquivos, preparados, commits, árvore
   limpa).
4. A caixa **"O que mudou"** lista as mudanças com `+`, `−` e `↝`.
5. Se o comando falhar, a bolinha **volta em vermelho** e a área de destino mostra um **X** com
   o motivo.
6. "Ver de novo" repete a última animação.

## Regras

### Caminho de cada comando

O cabeçalho do palco tem uma âncora **`$ terminal`**, de onde saem os comandos que não
movem arquivos.

| Comando | Animação |
|---|---|
| `git init` | bolinhas do terminal até a staging e o repositório, que "acendem"; etiqueta "repositório criado" |
| `git add` | uma bolinha por arquivo, do arquivo no diretório de trabalho até a staging; etiqueta "preparado" |
| `git commit` | bolinhas da staging até o commit novo; etiqueta "commit novo" no cartão |
| `git status` | do terminal, uma bolinha **vazada** vai até cada arquivo, espera um instante e volta **preenchida** (só leitura) |
| `git log` | o mesmo vai e volta, até cada commit |
| `touch` / `edit` | o arquivo pulsa; etiqueta "novo" ou "modificado" |

Antes das bolinhas, a linha do caminho "se desenha"; na chegada, um anel verde marca o
destino.

### Falha visível

| Situação | Área que falha | Etiqueta |
|---|---|---|
| comando Git antes do `git init` | repositório | "sem repositório" |
| `git commit` sem nada preparado | repositório | "nada preparado" |
| `git commit` sem mensagem | repositório | "falta a mensagem" |
| `git add` de arquivo inexistente | diretório de trabalho | "arquivo não existe" |
| `git log` sem commits | repositório | "sem commits" |

A bolinha sai do terminal, para na área de destino e estoura num anel vermelho com X
(`danger`); a área mostra a etiqueta do motivo por cerca de 1,5 s.

### Chips de estado

- Antes do `git init`: **Arquivos N** e **Repositório? não**.
- Depois: **Arquivos N · Preparados N · Commits N · Árvore limpa? sim/não**.
- "Árvore limpa?" usa `success` quando sim e `warning` quando não, sempre com o texto (a cor
  nunca é a única pista).

### "O que mudou"

Diferença entre o estado antes e depois do último comando, em linhas curtas:

- `+ repositório criado (.git)`
- `+ index.html na staging` / `↝ README.md atualizado na staging`
- `+ commit a1b2c3d "mensagem"` e `↝ commits 1 → 2`
- `+ notas.txt criado` / `↝ README.md modificado`
- Comando que não muda nada: "Nada mudou: o comando só mostra informações."

### Foco

Na prática, a área ligada ao conceito fica em destaque e as outras esmaecem levemente, com o
chip "Em foco": diretório de trabalho (Diretório de trabalho), staging (Staging area,
`git add`), repositório (Commit, Histórico, `git commit`). `git init` e `git status` não têm
foco, porque envolvem todas as áreas.

### Arquivos não rastreados

Depois do `git init`, arquivos que nunca foram adicionados têm a borda tracejada, até o
primeiro `git add`.

### Movimento e acessibilidade

- Duração do Ramo (`duration-move`, curva `cubic-bezier(.2,.8,.2,1)`); bolinhas com intervalo
  curto entre si.
- Velocidade constante (as bolinhas andam o mesmo número de pixels por segundo em qualquer
  caminho), para a distância não mudar o ritmo.
- Com `prefers-reduced-motion`, as bolinhas ficam paradas ao longo do caminho por um instante,
  sem movimento; etiquetas, chips e "O que mudou" continuam.
- A animação pausa quando o palco sai da tela ou a aba fica oculta.
- Etiquetas e falhas também aparecem na caixa "O que mudou" e na legenda, em texto.

## Dados e estados

- Estado do repositório antes e depois do último comando (para calcular "O que mudou").
- Nenhum dado novo do estudante.

## Tratamento de erros e limites

- Se o elemento de origem ou destino não existir na tela, a animação é omitida sem erro.
- Animações de comandos seguidos não se acumulam: cada comando cancela as bolinhas anteriores.

## Cenários de aceitação

### Cenário: git add
- Dado um repositório com `index.html` não rastreado (borda tracejada)
- Quando o estudante digita `git add index.html`
- Então uma bolinha vai do diretório de trabalho até a staging
- E o chip "Preparados" passa de 0 para 1
- E "O que mudou" mostra "+ index.html na staging"

### Cenário: commit sem nada preparado
- Dado um repositório sem nada na staging
- Quando o estudante digita `git commit -m "x"`
- Então a bolinha volta em vermelho e o repositório mostra "nada preparado"

### Cenário: git status
- Quando o estudante digita `git status`
- Então um anel passa por cada arquivo e "O que mudou" diz que nada mudou

### Cenário: árvore limpa
- Dado que tudo foi commitado
- Então o chip mostra "Árvore limpa? sim"

## Fora de escopo

- Apresentação em passos (mini-lição com linha do tempo), câmera com zoom e palco isométrico:
  ficam para uma próxima spec.
- Gestos de zoom e arraste no grafo de branches.

## Evidência de validação

- Testes automatizados de "O que mudou", dos chips e da classificação de falhas.
- Capturas no navegador em vários instantes da animação.
