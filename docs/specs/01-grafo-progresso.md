# Grafo de progresso

## Prioridade e status

- **Prioridade:** P1 (MVP)
- **Status:** rascunho para revisão do grupo
- **Decisões relacionadas:** D-014, D-016, D-017

## Objetivo

Mostrar ao estudante, a qualquer momento, onde ele está no domínio: quais conceitos já
domina, quais está desenvolvendo, quais estão disponíveis e quais ainda dependem de
pré-requisitos. Pedagogicamente, o grafo organiza o conteúdo e reduz a carga cognitiva
(briefing §5.1), porque deixa visível a ordem de estudo e o motivo de cada bloqueio.

## Contexto

- **Usuário:** estudante em uma sessão de até 25 minutos.
- **Estado inicial:** todos os conceitos com pontuação 0.
- **Fonte dos conceitos:** tabela de 18 conceitos do briefing §3.3 e `docs/grafo-git.html`.
- No MVP, 12 conceitos são ensináveis (D-017). Os outros 6 aparecem no grafo como
  "em breve", para que o estudante veja o caminho completo.

Conceitos do MVP: Versionamento de código, Git, Repositório Git, Repositório local,
Diretório de trabalho, Staging area, Commit, Histórico de commits, `git init` (parte do
conceito "`git init` e `git clone`"), `git status`, `git add`, `git commit`.

Fora do MVP ("em breve"): Repositório remoto, Branch, `git merge`, GitFlow,
Sincronização com remoto, `git worktree`.

## Jornada do usuário

1. O estudante abre o ITS e vê o grafo com todos os conceitos.
2. Cada conceito exibe seu estado com cor e rótulo de texto (não só cor).
3. O conceito recomendado pelo tutor aparece destacado.
4. Ao clicar em um conceito, o estudante vê a pontuação, o estado e, se estiver bloqueado,
   quais pré-requisitos faltam e com qual pontuação.
5. Após cada atividade avaliada, o grafo se atualiza.

## Regras

1. Cada conceito possui uma pontuação de 0 a 100 (spec 02).
2. Um conceito está **liberado** quando todos os seus pré-requisitos diretos *do MVP* têm
   pontuação ≥ 70. Conceitos sem pré-requisitos estão sempre liberados.
3. Exceção do MVP: o pré-requisito "Repositório remoto" de "`git init` e `git clone`" é
   ignorado na liberação, porque só `git init` é ensinado (D-017).
4. Estados exibidos, avaliados nesta ordem:

   | Estado | Condição |
   |---|---|
   | Em breve | conceito fora do MVP |
   | Bloqueado | algum pré-requisito direto do MVP abaixo de 70 |
   | Não pronto | liberado e pontuação < 50 |
   | Em desenvolvimento | liberado e pontuação entre 50 e 79 |
   | Apto para avançar | liberado e pontuação ≥ 80 |

5. Um conceito liberado não volta a ser bloqueado se um pré-requisito cair abaixo de 70
   depois. Nesse caso, o tutor recomenda revisar o pré-requisito (spec 04), mas não tira
   o acesso do estudante.
6. O grafo não pode conter ciclos. Isso é verificado por teste automatizado.

## Dados e estados

- `Concept { id, label, level (0–3), prerequisites: id[], inMvp: boolean }` — definido no
  código, a partir do briefing.
- `scores: Record<conceptId, number>` — vem do modelo do aluno (spec 02).
- `unlocked: Set<conceptId>` — conceitos já liberados na sessão, necessário para a regra 5.
- Nenhum dado pessoal. Os dados existem só na memória do navegador durante a sessão.

## Tratamento de erros e limites

- Um pré-requisito com id inexistente é erro de configuração e deve falhar no teste, não em
  tempo de execução.
- Pontuação fora de 0–100 nunca chega ao grafo (o modelo do aluno faz o *clamp*).
- Recarregar a página reinicia a sessão (sem persistência no 1º ciclo).

## Cenários de aceitação

### Cenário: início da sessão
- Dado que todas as pontuações são 0
- Quando o estudante abre o ITS
- Então "Versionamento de código" aparece como "Não pronto" e destacado
- E "Git" aparece como "Bloqueado", indicando "Versionamento de código: 0/70"
- E os 6 conceitos fora do MVP aparecem como "Em breve"

### Cenário: liberação por pré-requisito
- Dado que "Versionamento de código" tem 70
- Quando o grafo é recalculado
- Então "Git" passa de "Bloqueado" para "Não pronto"

### Cenário: múltiplos pré-requisitos
- Dado que "Diretório de trabalho" tem 85 e "Staging area" tem 60
- Então "`git status`" continua "Bloqueado", indicando "Staging area: 60/70"

### Cenário: exceção do `git init`
- Dado que "Repositório local" tem 70 e "Repositório remoto" tem 0
- Então "`git init`" está liberado

### Cenário: queda de pré-requisito após a liberação
- Dado que "Git" foi liberado e "Versionamento de código" cai de 75 para 65
- Então "Git" continua liberado

## Fora de escopo

- Edição do grafo pelo professor.
- Layout automático; o MVP usa posições fixas, como em `docs/grafo-git.html`.
- Persistência do progresso entre sessões.

## Evidência de validação

- Testes automatizados: ausência de ciclos, regras de liberação e cálculo de estado (todos
  os cenários acima).
- Revisão visual: estados distinguíveis por texto, além da cor.
