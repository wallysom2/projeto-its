# Atividades, feedback e recomendação

## Prioridade e status

- **Prioridade:** P1 (MVP)
- **Status:** aprovada (PR #1)
- **Decisões relacionadas:** D-015, D-017, D-018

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
    `git commit`.
- Cada conceito do MVP tem de 2 a 3 atividades no 1º incremento. Para chegar a 80 sem dicas
  são precisos 6 acertos, então as atividades de um conceito podem se repetir.

## Jornada do usuário

1. O tutor escolhe a próxima atividade e mostra a explicação da recomendação.
2. O estudante lê uma explicação curta do conceito (até ~80 palavras).
3. Resolve a atividade:
   - múltipla escolha: escolhe uma alternativa e clica em "Verificar";
   - terminal: digita comandos à vontade e clica em "Verificar" quando achar que concluiu.
4. O tutor avalia, aplica o evento (spec 02) e mostra feedback.
5. Se errou, pode tentar de novo ou abrir a próxima dica.
6. Se acertou, clica em "Continuar" e o ciclo recomeça.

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

### Seleção da próxima atividade

1. Candidatos: conceitos do MVP liberados e com pontuação < 80.
2. Escolher o de menor nível; em empate, a ordem da tabela do briefing §3.3.
3. Dentro do conceito, a atividade menos vezes concluída; em empate, a ordem definida.
4. Se não houver candidatos (todos ≥ 80), mostrar a tela de conclusão do MVP.

### Recomendação de revisão

- Após 2 erros seguidos na mesma atividade, se algum pré-requisito direto do conceito tiver
  pontuação < 80, o tutor sugere revisar o de menor pontuação. A sugestão é opcional: o
  estudante pode aceitar ou continuar.
- Se aceitar, a próxima atividade é desse pré-requisito; depois, a seleção volta ao normal.

### Explicação da recomendação

Toda atividade mostra uma linha com o motivo, gerada das regras acima. Exemplos:

- "Você está em **Staging area** (45/100). Os pré-requisitos estão dominados e este é o
  próximo conceito do caminho."
- "Sugerimos revisar **Diretório de trabalho** (62/100), que é base de **git add**."

## Dados e estados

- Por atividade em curso: tentativas, dicas abertas, se já recebeu parcial, erros seguidos.
- Por sessão: número de conclusões por atividade (para a regra de seleção).
- Finalidade: aplicar a tabela de eventos e escolher a próxima atividade.

## Tratamento de erros e limites

- Conceito do MVP sem atividades cadastradas → erro de configuração detectado por teste.
- Atividade com número de dicas diferente de 3 → erro detectado por teste.
- Atividade `choice` com `correctOption` fora de `options` → erro detectado por teste.

## Cenários de aceitação

### Cenário: primeira atividade
- Dado o início da sessão
- Então a atividade apresentada é de "Versionamento de código", de múltipla escolha
- E a explicação diz que é o primeiro conceito do caminho

### Cenário: dica gradual
- Dado uma atividade em andamento
- Quando o estudante abre a 1ª dica e acerta
- Então só a 1ª dica ficou visível e o evento é `correct_one_hint` (+10)

### Cenário: tarefa de terminal parcial
- Dado a tarefa "faça o primeiro commit do README.md", com verificações "README.md
  preparado ou commitado" e "existe 1 commit"
- Quando o estudante só executa `git add README.md` e verifica
- Então recebe parcial (+5), vê "✔ README.md preparado / ✘ existe 1 commit"
- E, se verificar de novo sem mudar nada, recebe `error_after_help` (−2)

### Cenário: sugestão de revisão
- Dado que "Staging area" tem 72 e o estudante erra duas vezes seguidas uma atividade de
  "`git add`"
- Então o tutor sugere revisar "Staging area"

### Cenário: avanço de conceito
- Dado que "Versionamento de código" chega a 80
- Então a próxima atividade é de "Git"

## Fora de escopo

- Geração automática de atividades ou dicas por IA.
- Diagnóstico inicial (pré-teste) — fica para um próximo incremento.
- Painel do professor.

## Evidência de validação

- Testes automatizados de seleção, avaliação (correta, parcial, erro) e consistência do
  conteúdo cadastrado.
- Sessão manual de ponta a ponta, conforme a seção de verificação do plano do MVP.
