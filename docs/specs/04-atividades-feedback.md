# Atividades, feedback e recomendação

## Prioridade e status

- **Prioridade:** P1 (MVP)
- **Status:** aprovada (PR #1)
- **Decisões relacionadas:** D-015, D-017, D-018, D-020, D-021

## Objetivo

Definir o ciclo pedagógico de uma atividade: escolher o que o estudante faz em seguida,
apresentar uma explicação curta, avaliar a resposta, dar feedback e dicas graduais, e
explicar por que a atividade foi recomendada. Apoia a ZDP de Vygotsky (dicas graduais
como mediação) e a carga cognitiva (uma coisa por vez).

## Contexto

- Duas modalidades (D-018):
  - **Múltipla escolha:** conceitos introdutórios — Versionamento de código, Git,
    Repositório Git, Repositório local, Diretório de trabalho, Staging area, Commit,
    Histórico de commits.
  - **Tarefa de terminal:** conceitos de comando — `git init`, `git status`, `git add`,
    `git commit` e Branch (`git branch`, `git switch`).
- Cada conceito do MVP tem de 2 a 3 atividades no 1º incremento. Para chegar a 80 sem dicas
  são precisos 6 acertos, então as atividades de um conceito podem se repetir.

## Jornada do usuário

1. O tutor escolhe o conceito do próximo bloco e mostra a explicação da recomendação.
2. Na primeira visita ao conceito, o estudante vê a apresentação (spec 05); nas seguintes,
   vai direto à prática (pode rever a apresentação).
3. Resolve a atividade:
   - múltipla escolha: escolhe uma alternativa e clica em "Verificar";
   - terminal: digita comandos à vontade e clica em "Verificar" quando achar que concluiu.
4. O tutor avalia, aplica o evento (spec 02) e mostra feedback.
5. Se errou, pode tentar de novo ou abrir a próxima dica.
6. Se acertou, segue para o próximo exercício do bloco. Ao fim do bloco, volta ao mapa.

## Regras

### Formato da atividade

- Comum: `id`, `conceptId`, `kind ('choice' | 'terminal')`, `prompt`, `hints` (exatamente
  3, da mais geral à mais específica).
- `choice`: `options[]`, `correctOption`, `feedbackByOption` (explica por que cada
  alternativa errada está errada, com foco no equívoco frequente).
- `terminal`: `initialState` (estado do simulador), `checks[]` (verificações sobre o estado
  final, cada uma com uma descrição — por exemplo "existe 1 commit", "README.md está no
  commit"). Uma verificação também pode observar os comandos executados **sem erro** na
  atividade (ex.: "você conferiu o estado com git status"), já que alguns comandos, como
  `git status` e `git log`, não alteram o estado. Cada tarefa tem ainda uma `solution`
  (sequência de comandos que a resolve), usada só nos testes.
- Para que uma tarefa sem nenhuma ação não receba parcial, condições negativas ("só
  index.html foi preparado") ficam na mesma verificação da condição positiva.

### Avaliação

- Múltipla escolha: certa ou errada (sem parcial).
- Terminal:
  - todas as verificações atendidas → correta;
  - algumas, mas não todas → parcial;
  - nenhuma → erro.
- A avaliação acontece só ao clicar em "Verificar". Comandos com erro no terminal geram
  mensagem didática, mas não alteram a pontuação.
- Evento `partial` vale no máximo uma vez por atividade. Um segundo parcial na mesma
  atividade conta como `error_after_help`.
- Abrir uma dica gera `help_request` (0) e conta para o evento do acerto.
- A atividade termina quando o estudante acerta. "Pular" é permitido e não altera a
  pontuação (registrado no histórico como pulada).
- Ao recomeçar uma tarefa de terminal ("Reiniciar"), o estado volta ao `initialState`; as
  tentativas e dicas já usadas continuam valendo.

### Feedback

- Sempre mostra: se acertou, a mudança de pontuação e o motivo (spec 02, regra 8).
- No erro de múltipla escolha: o `feedbackByOption` da alternativa escolhida.
- No erro ou parcial de terminal: quais verificações foram atendidas e quais faltam.

### Blocos de exercícios (D-020)

A prática é organizada em blocos: cada visita a um conceito tem até **3 exercícios**.

1. Ao iniciar um bloco, o conceito é escolhido entre os candidatos: conceitos do MVP
   liberados e com pontuação < 80. Escolhe-se o de menor nível; em empate, a ordem da
   tabela do briefing §3.3.
2. Dentro do conceito, cada exercício é a atividade menos vezes concluída; em empate, a
   ordem definida.
3. Um exercício termina quando o estudante acerta ou pula. Pular conta como exercício do
   bloco.
4. O bloco termina após o 3º exercício, ou antes, se o conceito chegar a 80. Então o
   estudante volta ao mapa, que mostra o novo próximo passo (que pode ser o mesmo conceito).
5. Se não houver candidatos (todos ≥ 80), mostrar a tela de conclusão do MVP.

### Recomendação de revisão (D-021)

- Após **3 erros seguidos** no mesmo exercício, se o conceito tiver pré-requisitos diretos,
  o tutor sugere revisar o de menor pontuação. A sugestão é opcional: o estudante pode
  aceitar ou continuar tentando.
- Não se exige que o pré-requisito esteja abaixo de 80: como os blocos seguem a ordem do
  caminho, os pré-requisitos já estão em 80 ou mais quando o estudante chega a um conceito,
  e com essa condição a revisão nunca apareceria (o protótipo também revisa um
  pré-requisito com 88).
- Se aceitar, faz **uma** atividade do pré-requisito (tela de revisão, spec 05). Ao acertar
  ou pular, **volta ao mesmo exercício**, com as tentativas e dicas que já tinha; a contagem
  de erros seguidos recomeça do zero.
- A revisão não conta como exercício do bloco, e a pontuação do conceito pausado não muda
  enquanto o estudante revisa. A atividade de revisão pontua normalmente para o
  pré-requisito.

### Explicação da recomendação

Toda atividade mostra uma linha com o motivo, gerada das regras acima. Exemplos:

- "Você está em **Staging area** (45/100). Os pré-requisitos estão dominados e este é o
  próximo conceito do caminho."
- "Sugerimos revisar **Diretório de trabalho** (62/100), que é base de **git add**."

## Dados e estados

- Por atividade em curso: tentativas, dicas abertas, se já recebeu parcial, erros seguidos.
- Por sessão: número de conclusões por atividade (para a regra de seleção), o bloco atual
  (conceito e número do exercício), os conceitos já apresentados e o exercício pausado
  durante uma revisão.
- Finalidade: aplicar a tabela de eventos e escolher a próxima atividade.

## Tratamento de erros e limites

- Conceito do MVP sem atividades cadastradas → erro de configuração detectado por teste.
- Atividade com número de dicas diferente de 3 → erro detectado por teste.
- Atividade `choice` com `correctOption` fora de `options` → erro detectado por teste.

## Cenários de aceitação

### Cenário: primeiro bloco
- Dado o início da sessão
- Então o próximo passo é "Versionamento de código", com 3 exercícios de múltipla escolha
- E a explicação diz que é o primeiro conceito do caminho

### Cenário: fim do bloco
- Dado o 3º exercício de um bloco
- Quando o estudante acerta ou pula
- Então volta ao mapa

### Cenário: fim antecipado do bloco
- Dado que "Git" tem 75 no 2º exercício do bloco
- Quando o estudante acerta sem dica (→ 100, clampado)
- Então o bloco termina e o estudante volta ao mapa

### Cenário: dica gradual
- Dado uma atividade em andamento
- Quando o estudante abre a 1ª dica e acerta
- Então só a 1ª dica ficou visível e o evento é `correct_one_hint` (+25)

### Cenário: tarefa de terminal parcial
- Dado a tarefa "faça o primeiro commit do README.md", com verificações "README.md
  preparado ou commitado" e "existe 1 commit"
- Quando o estudante só executa `git add README.md` e verifica
- Então recebe parcial (+15), vê "✔ README.md preparado / ✘ existe 1 commit"
- E, se verificar de novo sem mudar nada, recebe `error_after_help` (−5)

### Cenário: questões de previsão e de correção (D-037)
- Dado um conceito de comando (ex.: `git add`)
- Então ele tem, além das simulações de roteiro, uma questão "o que acontece se…?" (`-p1`,
  múltipla escolha) e uma tarefa "corrija o erro" (`-fix`, terminal com um deslize comum no
  estado inicial)
- E as atividades são servidas nesta ordem: primeira tarefa, `-p1`, `-fix`, demais

### Cenário: caderno passo a passo
- Dado uma tarefa de terminal em que o estudante já fez 5 verificações sem acertar
- Então a tela mostra o "Caderno passo a passo": os comandos da solução, em ordem, cada um
  com a legenda do que faz no repositório
- E o estudante digita os comandos no terminal e verifica de novo (D-030)

### Cenário: sugestão de revisão
- Dado que "Staging area" tem 84 e o estudante erra três vezes seguidas uma atividade de
  "`git add`"
- Então o tutor sugere revisar "Staging area"

### Cenário: volta ao exercício depois da revisão
- Dado que o estudante aceitou revisar "Staging area" depois de 3 erros e 1 dica em
  "`git add`"
- Quando acerta (ou pula) a atividade de revisão
- Então volta ao mesmo exercício de "`git add`", ainda com 3 tentativas e 1 dica
- E a pontuação de "`git add`" é a mesma de antes da revisão

### Cenário: avanço de conceito
- Dado que "Versionamento de código" chega a 80
- Então o próximo bloco é de "Git"

## Fora de escopo

- Geração automática de atividades ou dicas por IA.
- Diagnóstico inicial (pré-teste) — fica para um próximo incremento.
- Painel do professor.

## Evidência de validação

- Testes automatizados de seleção, avaliação (correta, parcial, erro) e consistência do
  conteúdo cadastrado.
- Sessão manual de ponta a ponta, conforme a seção de verificação do plano do MVP.
