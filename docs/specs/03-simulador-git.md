# Terminal e simulador de Git

## Prioridade e status

- **Prioridade:** P1 (MVP)
- **Status:** aprovada (PR #1)
- **Decisões relacionadas:** D-007, D-016, D-018, D-033

## Objetivo

Permitir que o estudante digite comandos Git num terminal didático e veja o efeito no
repositório simulado: arquivos passando do diretório de trabalho para a staging area e
desta para um commit, além de branches e do HEAD no histórico visual. Apoia o construtivismo
(prática ativa, erro como oportunidade) e a aprendizagem visual (D-007).

## Contexto

- Nada é executado no computador do estudante (briefing §7). O repositório existe só em
  memória.
- Cada atividade de terminal define um estado inicial (spec 04).
- A semântica segue a referência oficial do Git, simplificada.

## Jornada do usuário

1. O estudante vê o terminal e, ao lado, três colunas: **Diretório de trabalho**,
   **Staging area** e **Histórico de commits**.
2. Digita um comando e pressiona Enter.
3. O terminal mostra a saída, ou uma mensagem de erro didática.
4. A visualização se atualiza com animação curta (um arquivo "viaja" de coluna; um novo
   commit aparece no histórico).
5. Seta para cima recupera comandos anteriores.

## Regras

### Estado

- `initialized: boolean`
- `workingDir: Record<path, content>` — arquivos do diretório de trabalho
- `index: Record<path, content>` — o que está na staging area (o próximo commit inteiro,
  como no Git)
- `commits: Commit[]` com `{ id (7 caracteres, determinístico), message, snapshot, parentId, mergeParentId?, branch }`
  (`mergeParentId` só existe em commits de merge)
- `branches: Record<nome, commitId | null>` — cada nome aponta para seu commit mais recente
- `head: string` — nome da branch ativa; HEAD acompanha o ponteiro dessa branch
- Um commit avança apenas o ponteiro da branch ativa. Ao trocar de branch, arquivos e índice
  refletem o snapshot para o qual a branch aponta.
- Remoto (D-033): `hosted: Record<url, { commits, branches }>` são os repositórios "da
  internet" que existem no cenário da atividade; `origin` é a URL conectada; `tracking`
  guarda onde estavam as branches do origin na última troca (origin/main); `upstream` lista
  as branches vinculadas ao origin (`git push -u` ou `git clone`).
- Árvores de trabalho: `cwd` é a pasta atual; `workingDir`, `index` e `head` pertencem a ela, e
  `worktrees` guarda as outras. Commits e branches são compartilhados entre todas.

Estados derivados (como `git status` calcula):

- **Não rastreado:** está no `workingDir` e não está no `index`.
- **Modificado, fora da staging:** está nos dois, com conteúdo diferente.
- **Preparado para commit:** o `index` difere do snapshot do último commit (arquivo novo
  ou alterado).

### Comandos Git suportados

| Comando | Efeito | Erros didáticos |
|---|---|---|
| `git init` | `initialized = true` | Se já inicializado: "Reinitialized existing Git repository" (sem efeito, não é erro) |
| `git status` | Lista preparados, modificados e não rastreados; "nothing to commit, working tree clean" se nada | Fora de repositório |
| `git add <arquivo>` | Copia o arquivo do `workingDir` para o `index` | Arquivo inexistente; sem argumento |
| `git add .` | Adiciona todos os arquivos novos ou modificados | — |
| `git commit -m "mensagem"` | Cria commit com snapshot do `index` | Sem `-m` ou mensagem vazia; nada preparado |
| `git log` / `git log --oneline` | Lista o histórico alcançável pela branch ativa | Sem commits ainda |
| `git log --all` | Lista commits alcançáveis por todas as branches | Sem commits no repositório |
| `git branch` | Lista branches locais; `*` marca a ativa | Fora de repositório |
| `git branch <nome>` | Cria ponteiro no commit atual sem trocar o HEAD | Nome inválido ou branch já existente |
| `git switch <nome>` | Troca para a branch e seu snapshot | Branch inexistente ou mudanças locais pendentes |
| `git switch -c <nome>` | Cria uma branch no commit atual e já troca para ela | Nome inválido ou branch já existente |
| `git branch -d <nome>` | Apaga uma branch já integrada | Branch atual, aberta em outra pasta, inexistente ou não integrada |
| `git merge [--no-ff] [-m msg] <branch>` | Fast-forward, ou commit de merge com dois pais (três vias por arquivo) | Branch inexistente; mudanças pendentes; conflito (o simulador desfaz e explica, não resolve) |
| `git clone <url>` | Copia o repositório hospedado para a pasta vazia e vincula o origin | URL inexistente; pasta que já é repositório |
| `git remote add origin <url>` / `git remote -v` | Conecta o remoto (cria um repositório hospedado vazio se a URL for nova) / lista | URL inválida; origin já existe |
| `git push [-u] [origin <branch>]` | Envia os commits e move a branch no remoto | Sem remoto; sem upstream; rejeitado quando o remoto tem commits que faltam localmente |
| `git pull [origin <branch>]` | Traz os commits do remoto: fast-forward ou merge | Sem remoto; sem upstream; mudanças pendentes; branch inexistente no remoto |
| `git worktree add [-b <nova>] <pasta> [<branch>]` | Abre outra árvore de trabalho ligada ao mesmo histórico | Pasta existente; branch já aberta em outra pasta |
| `git worktree list` / `git worktree remove <pasta>` | Lista / remove uma árvore sem mudanças pendentes | Pasta principal ou atual; mudanças pendentes |
| `cd <pasta>` | Muda para outra árvore de trabalho (ex.: `cd ../projeto-hotfix`) | Pasta que não é uma árvore de trabalho |

"Fora de repositório": todo comando `git` exceto `init`, executado com
`initialized = false`, responde
`fatal: not a git repository` seguido de uma explicação em português ("Você ainda não
criou um repositório aqui. Use git init.").

### Comandos auxiliares (não Git, só para montar cenários)

| Comando | Efeito |
|---|---|
| `ls` | Lista arquivos do diretório de trabalho |
| `touch <arquivo>` | Cria arquivo vazio |
| `edit <arquivo>` | Simula uma edição (altera o conteúdo do arquivo) |
| `help` | Lista os comandos suportados |
| `clear` | Limpa a tela do terminal |

### Mensagens

- A saída imita o Git (em inglês, como o estudante verá na vida real). Toda mensagem de
  erro tem, logo abaixo, uma linha em português explicando o que aconteceu.
- Comando não suportado: "Comando não reconhecido neste simulador. Digite `help`."
- Comandos Git reais fora do MVP (ex.: `git merge`, `git push`): "Esse comando existe,
  mas será ensinado em outro conceito."

### Contrato

O simulador é uma função pura `run(state, input) → { state, output, error? }`, sem acesso a
DOM, rede ou disco. Isso permite testá-lo isoladamente.

## Dados e estados

- O estado do repositório e o histórico de comandos da atividade atual. Finalidade:
  validar a atividade e permitir ↑. Descartados ao trocar de atividade.

## Tratamento de erros e limites

- Aspas simples e duplas na mensagem de commit; mensagem sem aspas com uma palavra é
  aceita (`git commit -m teste`).
- Espaços extras são ignorados.
- Nomes de arquivo com espaço não são suportados no MVP.
- Entrada vazia: não faz nada.
- Limite de 200 caracteres por comando.

## Cenários de aceitação

### Cenário: comando antes do init
- Dado um repositório não inicializado
- Quando o estudante digita `git status`
- Então vê `fatal: not a git repository` e a explicação em português

### Cenário: fluxo completo
- Dado um repositório inicializado com `README.md` no diretório de trabalho
- Quando digita `git add README.md` e depois `git commit -m "primeiro commit"`
- Então o `index` contém `README.md`, existe 1 commit com a mensagem "primeiro commit"
- E `git status` responde "nothing to commit, working tree clean"

### Cenário: commit sem nada preparado
- Dado um repositório inicializado sem nada na staging area
- Quando digita `git commit -m "x"`
- Então vê "nothing to commit" e a explicação de que é preciso usar `git add` antes

### Cenário: arquivo modificado após o add
- Dado que `README.md` foi adicionado e depois editado com `edit README.md`
- Quando digita `git status`
- Então `README.md` aparece como preparado e também como modificado fora da staging area

### Cenário: arquivo inexistente
- Quando digita `git add nada.txt`
- Então vê `fatal: pathspec 'nada.txt' did not match any files` e a explicação

### Cenário: criar uma branch e trabalhar nela
- Dado que `main` tem um commit e o diretório está limpo
- Quando digita `git branch feature/login`
- Então `feature/login` aponta para o commit atual e o HEAD permanece em `main`
- Quando troca para `feature/login` e grava um commit
- Então só o ponteiro da feature avança e o grafo mostra as duas linhas

## Fora de escopo

- Merge, remoto, `git diff`, `git reset`, `git restore`, `.gitignore`.
- Execução de comandos reais.
- Pastas e caminhos com subdiretórios.

## Evidência de validação

- Testes automatizados para cada comando e cada erro da tabela.
- Teste manual da animação de `add` e `commit`.
