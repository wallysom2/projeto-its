# Telas da sessão

## Prioridade e status

- **Prioridade:** P1 (MVP)
- **Status:** rascunho para revisão do grupo
- **Decisões relacionadas:** D-007, D-013, D-019, D-020, D-021, D-024, D-025, D-026, D-027, D-036

## Objetivo

Organizar a sessão de até 25 minutos em cinco telas que seguem o ciclo pedagógico:
diagnosticar (mapa), propor (apresentação), praticar com feedback (prática), revisar
(revisão) e refletir (resumo). As telas usam o design system Ramo e os protótipos de
`docs/telas/` como referência visual.

## Contexto

- Os protótipos usam "Branch" como exemplo; as telas mostram os 18 conceitos do grafo (D-033).
- Não há persistência (briefing §7): recarregar a página começa do zero. "Nova sessão"
  mantém as pontuações enquanto a aba estiver aberta, para simular a sessão seguinte.

## Jornada do usuário

1. **Início e mapa:** vê a vizinhança do conceito atual no mapa, o próximo passo com o
   motivo e o domínio estimado dos conceitos próximos. Clica em "Começar".
2. **Apresentação do conceito** (só na 1ª visita ao conceito): título, sintaxe (nos
   conceitos de comando), o que muda e o que não muda, e o antes e depois no repositório.
   Clica em "Praticar".
3. **Prática:** primeiro lê a aula guiada do conceito atual, pode tirar dúvidas com o tutor
   no chat flutuante e rever conceitos anteriores já apresentados. O questionário permanece fechado até clicar em "Fazer
   questionário". Então faz até 3 exercícios (spec 04). Vê o medidor de domínio, o terminal com as
   áreas do Git (ou as alternativas), o feedback e a escada de dicas.
4. **Revisão** (opcional, após 3 erros seguidos): faz uma atividade do pré-requisito e volta
   ao exercício.
5. Ao fim do bloco, volta ao **mapa**. A qualquer momento, "Encerrar" leva ao **resumo**.

## Regras

### Cabeçalho (todas as telas)

- Marca "Ramo", nome da tela ou do conceito, relógio "sessão · N de 25 min" com barra e o
  link "Encerrar".
- Clicar na marca "Ramo" retorna ao início/mapa, mantendo a pontuação da sessão.
- Aos 25 minutos, aparece um aviso sugerindo encerrar. O aviso não bloqueia a sessão.

### Início e mapa

- O mapa mostra só a vizinhança do conceito do próximo passo: ele, seus pré-requisitos
  diretos, os pré-requisitos desses e os conceitos que dependem dele (5 a 8 nós).
- Estados: consolidado (≥ 80), em desenvolvimento (50–79), liberado, bloqueado e em breve
  (fora do MVP). O conceito atual tem borda mais grossa. A legenda nomeia cada estado.
- "Ver mapa completo" mostra os 18 conceitos.
- "Próximo passo": nome do conceito, motivo (spec 04, "Explicação da recomendação") e
  tamanho do bloco ("até 3 exercícios").
- "Domínio estimado": pontuação dos conceitos da vizinhança que estão no MVP.

### Apresentação do conceito

- Aparece na primeira vez que o conceito é visitado na sessão. Na prática, o link "Rever a
  apresentação" a abre de novo.
- Conceitos de comando: sintaxe com as partes variáveis destacadas.
- "Muda" e "Não muda": uma frase cada.
- Antes e depois: duas visualizações das áreas do Git, separadas pelo comando que causa a
  mudança. Conceitos sem transformação visível mostram um exemplo do dia a dia.

### Prática

- Em telas largas, usar duas colunas: mapa de progresso à esquerda e aula guiada com o
  questionário à direita; em telas estreitas, empilhar mapa e aula.
- A conversa com o agente tutor fica num botão flutuante no canto inferior direito, que abre
  uma janela de chat sobre a página (spec 07). O mesmo chat aparece na tela de Início.
- A coluna esquerda mostra o mapa focado no conceito atual, o botão "Fechar questionário"
  (só com o questionário aberto) e a barra de domínio do conceito atual.
- A barra existente mostra a pontuação atualizada após cada resposta e informa quando o
  estudante está apto para avançar (80+). Informa que se trata de estimativa, não nota, e
  que o feedback explica as mudanças.
- O cabeçalho da área principal destaca a etapa atual no formato "Etapa N - Nome", seguindo a
  ordem do grafo ("Introdução - Versionamento de código" para o primeiro conceito). Na revisão
  de um conceito anterior, mostra "Revisão: Nome" e lembra a etapa atual.
- O botão "Fazer questionário" abre a atividade abaixo da aula guiada; antes do clique, a
  questão fica fechada. Ele fica só no fim do cartão da aula (D-036); na revisão de um
  conceito anterior, o fim do cartão oferece "Voltar para" a etapa atual.
- Depois que o estudante abre o questionário, ele continua visível ao corrigir uma resposta
  e ao avançar para as próximas questões. O estudante pode fechá-lo no botão "Fechar
  questionário" (abaixo do mapa) e reabri-lo depois no fim da aula, com a atividade guardada (D-031); ele
  também fecha ao voltar ao mapa pelo Ramo, ao iniciar uma nova sessão ou ao trocar de conceito.
- O relógio da sessão e o lembrete de pausa só funcionam com o pomodoro ativado (D-032).
- Quando a pontuação do conceito atual chega a 80 ou mais, aparece na coluna esquerda,
  abaixo do mapa, o botão "Seguir para o próximo conceito", que inicia a próxima etapa
  recomendada (com o questionário fechado e um aviso de conceito concluído acima da aula). No
  questionário, "Próxima questão" continua no mesmo conceito, para quem quer chegar a 100.
- Ao acertar uma questão com o conceito em 80 ou mais, o cartão da atividade pergunta se o
  estudante quer "Seguir para o próximo conceito" ou "Continuar praticando" (D-036). Quem
  escolhe continuar não é perguntado de novo naquele conceito; o botão da coluna esquerda
  continua disponível.
- A mensagem oficial de ensino aparece como um cartão destacado com o fundo de destaque do
  Ramo na área principal.
- Ao abrir o questionário, a área principal mostra o enunciado. A barra de
  domínio fica visível na coluna esquerda, com marcas em 50 e 80 e o texto "faltam N para
  avançar".
- Múltipla escolha: alternativas e "Verificar".
- Antes do início da atividade, manter o botão "Fazer questionário" no fim da aula;
  conversar com o tutor ou rever um conceito anterior não apresenta a questão nem altera pontuação.
- Terminal: terminal escuro com o título `~/projeto (main)` (ou `~/projeto` antes do
  `git init`), as áreas do Git ao lado, "Verificar" e "Reiniciar tarefa". Arquivos e
  commits se movem entre as áreas a cada comando (animação de 520 ms, desligada com
  `prefers-reduced-motion`).
- Feedback: marca ✓ (correto), ~ (parcial) ou ! (erro), a mudança de pontuação no formato
  "+40 · git add" e o texto de ajuda.
- Escada de dicas: "Dica curta", "Dica com um passo" e "Exemplo resolvido". Os degraus
  fechados mostram só o nome. Ao lado, quanto um acerto vale agora (+40, +25 ou +15).
- Depois do acerto: "Próximo exercício" ou, no último exercício do bloco, "Voltar ao mapa".

### Revisão

- Título explicando o passo atrás, a pergunta do pré-requisito e o painel "Por que estou
  vendo isto?" com o número de erros, a pontuação do pré-requisito ("revisar") e a do
  conceito pausado ("pausado").
- Avisa que a pontuação do conceito pausado não cai e que o estudante volta ao mesmo
  exercício.
- "Pular e voltar ao exercício" sai da revisão sem responder.

### Resumo

- Para cada conceito que mudou na sessão: pontuação inicial → final e a diferença.
- Conceitos liberados na sessão.
- Contagens: exercícios concluídos, dicas usadas, revisões feitas.
- Comandos que o estudante acertou nas tarefas de terminal.
- Uma pergunta de reflexão ("Para pensar") e o próximo conceito recomendado.
- Botões "Nova sessão" (zera o relógio e as contagens, mantém as pontuações) e "Voltar ao
  mapa".
- Quando todos os conceitos do MVP estão ≥ 80, o resumo é também a tela de conclusão.

### Voz e acessibilidade (Ramo)

- Sem emoji. Saída do Git em inglês; explicações em português.
- Estado e status sempre com texto, letra ou símbolo além da cor (`U M A ✓`, ✓ ~ !).
- Foco visível em todos os controles; tema claro ou escuro conforme o sistema.

## Dados e estados

- Tela atual, relógio da sessão (início), pontuações no início da sessão e os dados da
  spec 04. Tudo em memória, sem dados pessoais.

## Tratamento de erros e limites

- Conceito do MVP sem apresentação cadastrada → erro detectado por teste.
- Demonstração (antes e depois) cujo comando falha ou não muda o estado → erro detectado
  por teste.

## Cenários de aceitação

### Cenário: primeira visita
- Dado o início da sessão
- Quando o estudante clica em "Começar"
- Então vê a apresentação de "Versionamento de código"
- E, ao clicar em "Praticar", vê "Exercício 1 de 3"

### Cenário: segunda visita ao mesmo conceito
- Dado que o bloco de "Versionamento de código" terminou com 45 pontos
- Quando o estudante clica em "Começar" no mapa
- Então vai direto à prática, sem a apresentação

### Cenário: revisão
- Dado 3 erros seguidos num exercício de "`git add`" com "Staging area" em 72
- Quando o estudante aceita a revisão
- Então vê a tela de revisão com uma atividade de "Staging area"
- E, ao responder, volta ao mesmo exercício de "`git add`"

### Cenário: encerrar
- Dado uma sessão em andamento
- Quando o estudante clica em "Encerrar"
- Então vê o resumo com as mudanças de pontuação desde o início da sessão

### Cenário: 25 minutos
- Dado que a sessão passou de 25 minutos
- Então o cabeçalho mostra um aviso sugerindo encerrar, sem interromper o exercício

## Fora de escopo

- Persistência entre sessões e login.
- Grafo de commits com branches (`CommitGraph`), worktree e área "Remoto": entram com os
  conceitos de branch e remoto.

## Evidência de validação

- Testes automatizados das transições de tela, dos blocos, da revisão e do conteúdo das
  apresentações.
- Percurso automatizado no navegador (Playwright) com capturas nos temas claro e escuro,
  comparadas com `docs/telas/`.
