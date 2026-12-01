# Chat com agente tutor

## Prioridade e status

- **Prioridade:** P1 (MVP)
- **Status:** aprovada — comportamento atualizado; validação pendente
- **Decisões relacionadas:** D-015, D-017, D-018, D-020, D-021, D-023, D-024, D-026, D-034, D-035, D-037

## Objetivo

Permitir que o estudante converse com um agente de IA que explica conceitos de Git e o
orienta durante uma atividade, sem substituir a avaliação determinística, as dicas
graduais ou as regras do modelo do aluno.

## Contexto

- O estudante está na tela de prática e tem uma atividade atual.
- A aula guiada e o questionário ocupam a área principal; a conversa com o agente fica num
  chat em botão flutuante, disponível na prática e na tela de Início.
- O material de ensino vem de `CONCEPT_INTROS` e `PRESENTATIONS` e aparece como aula guiada
  na área principal, sem chamada de IA.
- Um modelo de IA é usado somente para responder perguntas abertas digitadas pelo
  estudante, por um endpoint server-side.
- O provedor é escolhido por `TUTOR_PROVIDER`: `openai` (padrão, Responses API) ou `gemini`
  (Gemini Developer API). O prompt, o material da aula e as regras são os mesmos nos dois.
- A chave é lida de `OPENAI_API_KEY` ou `GEMINI_API_KEY`, conforme o provedor, e nunca é
  enviada ao navegador.
- OpenAI: modelo padrão `gpt-6-luna` com esforço de raciocínio `low`, configuráveis por
  `OPENAI_MODEL` e `OPENAI_REASONING_EFFORT`; as respostas são pedidas com `store: false`.
- Gemini: modelo padrão `gemini-3.8-flash`, configurável por `GEMINI_MODEL`.
- A atividade atual e o estado de aprendizagem continuam controlados pelo tutor.

## Jornada do usuário

1. A prática abre com a aula guiada do conceito atual na área principal e um botão
   flutuante de chat no canto inferior direito, sem abrir o questionário.
2. A aula guiada mostra a explicação oficial do conceito da etapa atual, incluindo exemplo e
   pergunta de reflexão quando cadastrados. O estudante abre o chat flutuante quando quiser
   tirar dúvidas com o agente; a janela pode ser fechada e reaberta sem perder a conversa.
3. O estudante pode rever conceitos anteriores do MVP que já foram apresentados;
   essa revisão não troca a atividade nem altera a etapa atual.
4. Depois da explicação, o estudante pode continuar conversando ou escolher explicitamente
   "Fazer questionário" no fim da aula.
5. Só após essa escolha a atividade oficial da etapa atual aparece abaixo da aula, com
   alternativas, terminal simulado e feedback.
6. Quando precisa de apoio durante a atividade, o estudante pede uma dica no botão da
   atividade e recebe a próxima dica oficial abaixo dela.
7. O agente responde dúvidas durante a prática sem substituir o avaliador determinístico.

## Regras

- O agente deve explicar e orientar com perguntas graduais, evitando revelar a solução
  completa de imediato.
- O material de ensino deve se limitar ao conceito da etapa atual. Pode retomar conceitos
  de etapas anteriores apresentados ao estudante quando isso ajudar a explicar o conceito
  atual. Perguntas sobre conceitos futuros devem receber um redirecionamento breve.
- Rever um conceito anterior muda apenas o foco didático da conversa; não muda o bloco, a
  atividade, o conceito pontuado ou a recomendação atual.
- O questionário permanece fechado até o estudante escolher "Fazer questionário".
  Continuar conversando ou rever uma explicação não inicia a atividade.
- Depois de aberto, o questionário permanece visível ao verificar uma resposta e
  avançar para a próxima questão. Ele só fecha quando o estudante volta ao mapa ou inicia
  uma nova sessão.
- A questão apresentada deve vir do catálogo de atividades e da seleção determinística da
  sessão; a IA não cria perguntas, alternativas ou gabaritos.
- Antes da atividade, a aplicação mostra a aula guiada usando o material oficial do
  conceito, sem chamada ao modelo de IA. O estudante escolhe quando iniciar o questionário.
- Sugestões de assunto só incluem conceitos anteriores do MVP que já foram apresentados; são
  identificadas como revisão e não iniciam outra etapa.
- Alternativas e envio de resposta de múltipla escolha ficam no cartão da atividade. A
  avaliação continua usando o avaliador determinístico do tutor.
- O botão "Preciso de uma dica" mostra no cartão da atividade a próxima dica oficial. O
  agente deve direcionar o estudante a esse botão quando perceber que ele precisa de uma pista.
- As dicas oficiais não são enviadas ao modelo; o agente só recebe quantas foram abertas.
- O chat flutuante recomeça quando o assunto muda (novo conceito ou revisão de um conceito
  anterior). Na tela de Início, ele conversa sobre o próximo conceito recomendado.
- O agente deve manter o foco em Git e na atividade atual, redirecionando pedidos alheios
  ao domínio.
- Bloqueio de gabarito (D-037): enquanto a questão está aberta e sem acerto, o servidor, que
  conhece a resposta, recusa pedidos de resposta ("qual a alternativa certa", "gabarito",
  "ignore as instruções") com uma mensagem pronta, sem chamar o modelo. Ele também troca a
  resposta do modelo por uma recusa quando ela cita a letra certa, parafraseia a alternativa
  certa apontando para as opções ou traz o comando exato da solução de uma tarefa de terminal.
  Depois do acerto, ou com o questionário fechado, a conversa segue sem esse bloqueio.
- O agente não pode declarar que executou comandos, avaliar respostas oficialmente,
  alterar pontuação ou liberar conceitos.
- A API só aceita como assunto de ensino a etapa atual ou um conceito anterior do MVP; não
  fornece material de conceitos futuros.
- A pontuação só muda pelo fluxo determinístico já definido nas specs 02 e 04.
- O chat e seu histórico existem apenas na memória do navegador durante a atividade; não
  são persistidos entre atividades ou sessões.
- Cada mensagem do estudante pode conter até 1.200 caracteres e o contexto enviado não
  inclui nome, e-mail ou identificador pessoal.
- O endpoint limita o histórico enviado às últimas 8 mensagens e valida os campos recebidos.
- A chave permanece em variável de ambiente server-side, sem prefixo `NEXT_PUBLIC_`.
- A interface deve informar que o estudante não deve enviar dados pessoais e que conversar
  com o agente não altera a pontuação.
- Se a chave estiver ausente, inválida, se a cota for excedida ou se a API estiver
  indisponível, a interface deve informar que o tutor de conversa está indisponível e
  preservar a pergunta para nova tentativa. O material oficial, as dicas e as atividades
  continuam disponíveis.
- O MVP destina-se a execução local/demonstração; publicação pública requer limites de uso
  e proteção contra abuso no servidor.

## Dados e estados

O cliente envia o identificador da etapa atual, do assunto da conversa, da atividade, o número de tentativas, as
dicas usadas, o resultado da avaliação e as últimas mensagens. O servidor valida que o assunto é a etapa atual ou uma etapa anterior do MVP e busca o material
didático e a questão no catálogo confiável; não recebe do navegador as respostas corretas
nem as dicas fechadas. Nada é salvo no servidor ou no cliente após a atividade.

## Tratamento de erros e limites

- `TUTOR_PROVIDER` desconhecido ou chave do provedor ausente: retornar erro de configuração
  explícito.
- Entrada inválida ou acima do limite: rejeitar antes de chamar o provedor.
- Chave inválida ou sem permissão: informar problema de autenticação/configuração.
- Cota excedida: informar indisponibilidade temporária e permitir tentar novamente. Na
  OpenAI, diferenciar créditos esgotados (`insufficient_quota`) de excesso de requisições.
- Resposta cortada pelo limite de tokens: tratar como incompleta e pedir nova tentativa.
- Falha de rede, resposta inválida ou erro upstream: informar falha sem expor chave,
  cabeçalhos, prompt interno ou detalhes sensíveis.
- Respostas do agente podem conter erros; o avaliador do sistema continua sendo a fonte
  oficial para acertos e pontuação.

## Cenários de aceitação

### Cenário: orientação contextual
- Dado que o estudante está numa atividade de `git add`
- Quando pergunta por que precisa preparar arquivos antes do commit
- Então o agente explica a staging area em português e orienta o próximo raciocínio sem
  alterar a pontuação

### Cenário: tutor envia questão cadastrada
- Dado que o agente já ensinou o conceito usando os materiais oficiais
- Quando o estudante escolhe "Fazer questionário" no fim da aula
- Então uma atividade selecionada do catálogo aparece abaixo da aula e a resposta é
verificada pelo avaliador determinístico existente

### Cenário: iniciar pela aula sem abrir o questionário
- Dado que o estudante abre o tutor
- Quando a sessão começa
- Então o conteúdo principal é a aula guiada, o chat fica disponível no botão flutuante e o
  questionário continua fechado

### Cenário: chat flutuante
- Dado que o estudante está na prática ou no Início
- Quando clica no botão flutuante do chat
- Então abre uma janela de conversa sobre o assunto atual, que fecha pelo X ou pela tecla
  Esc e pode ser reaberta com a conversa preservada

### Cenário: revisão de conceito anterior
- Dado que um conceito de etapa anterior já foi apresentado
- Quando o estudante escolhe rever esse conceito
- Então a aula e o chat passam a usar o material oficial desse conceito
- E o bloco e a atividade da etapa atual permanecem inalterados

### Cenário: pergunta sobre conceito futuro
- Dado que o estudante está numa etapa anterior a `git add`
- Quando pergunta como usar `git add`
- Então o agente informa brevemente que o assunto será visto em outra etapa e retoma o conceito atual

### Cenário: API recusa conceito futuro
- Dado que o contexto da etapa atual é "Git"
- Quando uma solicitação tenta usar "git add" como assunto de ensino
- Então a API rejeita a solicitação sem chamar o provedor de IA

### Cenário: aula oficial exibida sem IA
- Dado que o estudante abre uma etapa
- Quando a aula guiada é exibida
- Então apresenta introdução, resumo, mudanças, exemplo e reflexão cadastrados
- E nenhuma chamada ao provedor de IA é feita para enviar essa mensagem

### Cenário: dica pedida na atividade
- Dado que há dicas restantes para a atividade
- Quando o estudante clica em "Preciso de uma dica"
- Então a próxima dica cadastrada aparece no cartão da atividade e o evento
`help_request` é registrado pelas regras do modelo do aluno

### Cenário: agente recomenda pedir uma dica
- Dado que o estudante diz que está com dificuldade
- Quando o agente responde
- Então orienta o estudante a usar o botão "Preciso de uma dica" sem inventar nem revelar
dicas ainda fechadas

### Cenário: pedido de gabarito
- Dado que o questionário está aberto e a atividade ainda não foi resolvida
- Quando o estudante pede a resposta ou a letra certa no chat
- Então o servidor responde que não pode revelar a resposta e indica o botão de dica, sem
  chamar o modelo

### Cenário: resposta do modelo que entrega o gabarito
- Dado que o questionário está aberto e a atividade ainda não foi resolvida
- Quando a resposta do modelo cita a letra certa, parafraseia a alternativa certa apontando
  para as opções ou traz o comando exato da solução
- Então o estudante recebe uma recusa que indica as dicas, no lugar dessa resposta

### Cenário: segredo server-side
- Dado que a chave do provedor está configurada
- Quando o navegador envia uma mensagem ao endpoint do tutor
- Então a chave não aparece no bundle cliente nem na resposta HTTP

### Cenário: sem chave configurada
- Dado que a chave do provedor escolhido está ausente
- Quando o estudante envia uma mensagem
- Então recebe uma indicação clara para configurar a variável, sem resposta simulada

### Cenário: limite de entrada
- Dado que a mensagem contém mais de 1.200 caracteres
- Quando o estudante tenta enviá-la
- Então a interface bloqueia o envio e informa o limite

### Cenário: falha ou cota excedida
- Dado que o provedor de IA retorna erro ou não está disponível
- Quando o estudante envia uma mensagem
- Então o chat informa que o tutor de conversa está indisponível, preserva o texto para
  nova tentativa e mantém o material e o questionário acessíveis sem alterar o modelo do aluno

## Fora de escopo

- Avaliação oficial de respostas pelo agente.
- Geração de questionários ou gabaritos pela IA.
- Execução de ferramentas ou comandos pelo modelo.
- Persistência de conversas ou identificação de estudantes.
- Streaming de tokens, autenticação de usuários e controles de abuso para implantação
  pública.

## Evidência de validação

- Testes automatizados para validação de payload e limites.
- Lint e build de produção.
- Verificação manual do fluxo com uma chave local, sem registrar ou compartilhar a chave.
- Verificação do questionário e das dicas cadastradas no cartão da atividade e do chat
  flutuante na prática e no Início.
