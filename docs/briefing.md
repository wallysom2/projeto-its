# Briefing do ITS

> **Status:** rascunho de inception  
> **Objetivo deste documento:** registrar o pré-projeto do Intelligent Tutoring System (ITS) antes de qualquer implementação.

## 0. Fonte obrigatória para a construção do briefing

Antes de propor, preencher ou revisar qualquer decisão deste documento, leia o
[EnunciadoDoProjeto.pdf](./EnunciadoDoProjeto.pdf). Ele é a referência oficial da atividade
e deve ser usado para verificar se o pré-projeto atende ao que foi solicitado na Unidade 3.

Ao continuar este briefing, a equipe — e qualquer pessoa ou ferramenta de IA que apoiar a
inception — deve consultar o PDF e usar suas perguntas-guia, seu exemplo de ITS e seus
critérios de entrega como orientação. O enunciado não deve ser apenas citado: suas exigências
devem ser convertidas em decisões específicas do nosso projeto.

### 0.1 Requisitos do enunciado incorporados neste documento

O briefing deverá responder às cinco partes solicitadas:

1. integrantes e responsabilidades;
2. domínio e grafo de conceitos;
3. modelo de aluno e regra de atualização;
4. inspirações teóricas e sua relação com funcionalidades;
5. fluxo de uso e limites do escopo.

Também devemos observar as seguintes restrições do enunciado:

- o pré-projeto deve ser suficientemente claro para outra pessoa programar o ITS;
- nenhum código deve ser gerado antes da conclusão do pré-projeto;
- o domínio deve ser pequeno e bem delimitado, com aproximadamente 10 a 20 conceitos;
- o grafo deve apresentar pré-requisitos diretos, não possuir ciclos e incluir sua fonte;
- o modelo do aluno deve guardar, no mínimo, uma medida de 0 a 100 por conceito;
- a regra de atualização deve relacionar eventos e alterações nessa medida;
- devem ser registradas pelo menos uma limitação da regra de atualização;
- três ideias teóricas da psicopedagogia devem justificar funcionalidades concretas;
- o fluxo de uma sessão deve ser descrito em 5 a 8 passos;
- o escopo deve declarar pelo menos duas coisas que o ITS não fará nesta versão.

Sempre que uma decisão deste documento divergir do enunciado, a equipe deve registrar a
divergência no **Registro de decisões**, justificar a escolha e confirmar se ela é aceitável
para a avaliação da disciplina.

## 1. Contexto

Este projeto é o trabalho final da unidade de Inteligência Artificial para Educação. A proposta é conceber um **Sistema Tutor Inteligente (ITS)** que use técnicas de IA para apoiar a aprendizagem de estudantes de forma adaptativa, explicável e pedagogicamente orientada.

Neste momento, o foco não é construir o sistema. O foco é alinhar:

- o problema educacional que será abordado;
- o domínio de conhecimento;
- o modelo do aluno;
- o modelo pedagógico;
- os critérios para avaliar se a solução será útil.

As decisões deste briefing serão refinadas durante a prática de inception e transformadas em especificações antes da codificação.

## 2. Visão do produto

### 2.1 Problema a investigar

Estudantes com diferentes níveis de conhecimento, ritmos e dificuldades recebem, com frequência, a mesma explicação e a mesma sequência de atividades. Isso dificulta a identificação de lacunas de conhecimento e reduz a capacidade de oferecer feedback no momento adequado.

### 2.2 Proposta inicial

Criar um ITS capaz de:

1. apresentar conteúdos e atividades de um domínio delimitado;
2. observar evidências de aprendizagem, como respostas, tentativas e erros;
3. manter uma representação evolutiva do conhecimento do estudante;
4. selecionar a próxima intervenção pedagógica de acordo com essa representação;
5. explicar ao estudante por que uma dica, revisão ou atividade foi recomendada;
6. fornecer informações úteis para avaliação do processo de aprendizagem.

O tutor deverá priorizar uma experiência de aprendizagem **visual e interativa**. Sempre que
possível, a execução de um comando deverá produzir uma representação visual da mudança
provocada no repositório, no histórico ou no grafo de branches. Por exemplo, ao criar uma
branch, o sistema poderá animar ou destacar visualmente a ramificação criada a partir do
commit atual. A visualização deve complementar a explicação e a atividade prática, não
substituir a compreensão do comando.

### 2.3 Resultado esperado

Ao final da concepção, teremos uma especificação clara o suficiente para orientar uma implementação futura em uma prática de **SDD (Spec-Driven Development)**, sem confundir hipótese de projeto com decisão já validada.

## 3. Domínio de conhecimento

> Esta seção deve ser fechada durante a inception. Não iniciar a implementação antes de escolher um domínio com escopo avaliável.

O domínio deverá conter aproximadamente **10 a 20 conceitos**, conforme a orientação do
enunciado. Para cada conceito, será necessário indicar seus pré-requisitos diretos e
verificar que o grafo não contém ciclos. A fonte usada para selecionar os conceitos e ordenar
o ensino também deverá ser registrada.

### 3.1 Domínio candidato

- **Área:** Git e versionamento de código
- **Público-alvo:** pessoas entre 15 e 35 anos com interesse em programação
- **Nível de conhecimento inicial esperado:** noções de lógica de programação e início do
  contato com comandos, mas nenhum conhecimento prévio de Git
- **Idioma:** Português brasileiro, salvo decisão diferente.
- **Duração máxima de uma sessão:** 25 minutos.

### 3.2 Recorte inicial

O ITS ensinará fundamentos de Git e versionamento de código, com foco em pessoas
interessadas em programação. O recorte deverá ser pequeno o suficiente para um protótipo
acadêmico e grande o suficiente para permitir adaptação. Ele deve conter:

- um conjunto limitado de conceitos relacionados;
- pré-requisitos identificáveis;
- exercícios com diferentes níveis de dificuldade;
- respostas que produzam evidências sobre os conceitos dominados ou não dominados;
- possibilidades de feedback e dicas graduais.

O recorte também incluirá o conceito de **`git worktree`**, relacionando-o ao trabalho com
múltiplas árvores de trabalho associadas ao mesmo repositório. A experiência deverá mostrar
visualmente como uma nova worktree se relaciona ao repositório e à branch correspondente,
além de explicar quando esse recurso é útil.

### 3.3 Estrutura esperada do conhecimento

O domínio será descrito por um mapa ou grafo de conceitos:

```text
Conceito A
├── pré-requisito: Conceito B
└── pré-requisito: Conceito C
```

Para cada conceito, registrar posteriormente:

| Campo | Descrição |
|---|---|
| Identificador | Nome estável do conceito |
| Descrição | O que o estudante deve compreender ou fazer |
| Pré-requisitos | Conceitos necessários anteriormente |
| Evidências | Respostas ou comportamentos que indicam aprendizagem |
| Erros frequentes | Equívocos que o ITS deve reconhecer |
| Atividades | Questões, exemplos ou tarefas relacionadas |
| Critério de domínio | Evidência mínima para considerar o conceito aprendido |

O primeiro recorte terá **18 conceitos**, organizados em níveis de pré-requisito:

| Nível | Conceito | Pré-requisitos diretos |
|---:|---|---|
| 0 | Versionamento de código | Nenhum |
| 0 | Git | Versionamento de código |
| 0 | Repositório Git | Git |
| 1 | Repositório local | Repositório Git |
| 1 | Repositório remoto | Repositório Git |
| 1 | Diretório de trabalho | Repositório local |
| 1 | Staging area | Diretório de trabalho |
| 1 | Commit | Staging area |
| 1 | Histórico de commits | Commit |
| 2 | `git init` e `git clone` | Repositório local, Repositório remoto |
| 2 | `git status` | Diretório de trabalho, Staging area |
| 2 | `git add` | Staging area |
| 2 | `git commit` | Commit, Histórico de commits |
| 2 | Branch | Histórico de commits |
| 3 | `git merge` | Branch |
| 3 | GitFlow | Branch, `git merge` |
| 3 | Sincronização com remoto (`git push` e `git pull`) | Repositório remoto, Histórico de commits |
| 3 | `git worktree` | Branch, Repositório local |

O grafo visual deste recorte está em [`grafo-git.html`](./grafo-git.html). A tabela e a figura
devem ser revisadas durante a inception para confirmar se cada seta representa um
pré-requisito real e se não há ciclos.

Fontes do recorte:

- [Pro Git, Scott Chacon e Ben Straub](https://git-scm.com/book/pt-br/v2), referência
  introdutória amplamente utilizada;
- [Referência oficial do Git](https://git-scm.com/docs), para a semântica dos comandos;
- [Documentação oficial do GitHub sobre GitHub flow](https://docs.github.com/pt/get-started/using-git/github-flow),
  para branches, revisão e integração;
- [Documentação oficial do GitHub sobre primeiros passos com Git](https://docs.github.com/pt/get-started/learning-to-code/getting-started-with-git),
  para a sequência introdutória de uso;
- [Documentação oficial de `git worktree`](https://git-scm.com/docs/git-worktree);
- [Gitflow Workflow, Atlassian](https://www.atlassian.com/git/tutorials/comparing-workflows/gitflow-workflow),
  como referência complementar para GitFlow.

O enunciado da atividade e o material de aula orientam a seleção pedagógica. A referência
específica utilizada para cada conceito deverá ser registrada antes da entrega final.

### 3.4 Limites do domínio

O primeiro ciclo não deverá incluir:

- conteúdos fora do recorte definido;
- avaliação de competências que não possuam evidências observáveis;
- decisões de alto impacto, como aprovação ou reprovação;
- inferências sobre características pessoais não necessárias para a aprendizagem.

### 3.5 Objetivos de aprendizagem

Ao final do ITS, o estudante deverá ser capaz de:

1. **Compreender** as definições fundamentais de Git e versionamento, distinguindo
   repositório, diretório de trabalho, staging area, commit, branch e repositório remoto.
2. **Executar** o fluxo básico de versionamento, utilizando comandos para criar ou clonar um
   repositório, verificar alterações, preparar arquivos, criar commits, consultar o histórico
   e sincronizar alterações.
3. **Aplicar** o GitFlow em um cenário de desenvolvimento, criando branches de funcionalidade,
   integrando alterações, preparando releases e realizando correções urgentes com branches de
   hotfix.
4. **Utilizar** o `git worktree` para trabalhar com múltiplas árvores de trabalho associadas
   ao mesmo repositório, explicando a relação entre cada worktree, sua branch e o histórico
   compartilhado.

Os objetivos deverão ser avaliados por perguntas ou tarefas práticas verificáveis. A avaliação
deverá mostrar não apenas se o estudante conhece a sintaxe, mas se compreende o efeito do
comando no estado do repositório. Sempre que um comando for executado, o ITS deverá buscar
mostrar visualmente a transformação correspondente, como uma branch sendo ramificada, um
commit sendo adicionado ou uma nova worktree sendo associada a uma branch.

## 4. Modelo do aluno

O modelo do aluno representa o que o ITS sabe, ou estima, sobre o estado de aprendizagem de cada estudante. Ele deve ser tratado como uma hipótese revisável, e não como uma classificação definitiva da pessoa.

Conforme o enunciado, a primeira versão deverá manter **um número de 0 a 100 para cada
conceito**. A regra de atualização será documentada em uma tabela que relacione cada evento
observável — por exemplo, resposta correta, resposta parcial, erro ou pedido de ajuda — à
mudança na pontuação. Também será necessário definir o limiar de domínio, o que muda quando
ele é atingido e pelo menos uma limitação conhecida da regra.

### 4.1 Informações consideradas

O modelo inicial poderá acompanhar:

- conceitos estudados;
- probabilidade ou nível estimado de domínio por conceito;
- histórico de respostas;
- número de tentativas;
- tipos de erro;
- uso de dicas;
- tempo aproximado de resolução, quando pedagogicamente relevante;
- confiança declarada pelo estudante, se essa interação for incluída;
- data e sequência das interações.

### 4.2 Informações não consideradas no primeiro ciclo

Não serão inferidos ou armazenados, sem justificativa pedagógica e consentimento adequado:

- traços de personalidade;
- diagnósticos clínicos;
- origem, raça, gênero ou outras características sensíveis;
- desempenho futuro como se fosse uma certeza;
- qualquer atributo que não seja necessário para orientar a aprendizagem.

### 4.3 Representação inicial

Para cada estudante e conceito, considerar uma estrutura conceitual semelhante a:

```text
Estado do conceito
├── domínio estimado: desconhecido | inicial | em desenvolvimento | consolidado
├── confiança da estimativa: baixa | média | alta
├── evidências observadas
├── erros recorrentes
└── próxima ação recomendada
```

O primeiro ciclo usará um modelo baseado em regras, com uma pontuação contínua de 0 a 100
para cada conceito. A pontuação é uma estimativa explicável do domínio, não uma afirmação
de que o estudante conhece exatamente uma porcentagem fixa do conteúdo.

### 4.4 Atualização do modelo

Cada nova evidência deverá responder:

1. qual conceito foi mobilizado;
2. se a resposta indica compreensão, dúvida ou erro;
3. se o erro é conceitual, procedimental ou de interpretação;
4. quanto a nova evidência deve alterar a estimativa;
5. qual intervenção é mais adequada em seguida.

O sistema deve preservar a possibilidade de revisão da estimativa e evitar que uma única resposta determine o estado do aluno.

#### Regra adotada para o primeiro ciclo

Cada conceito começa com pontuação **0** e permanece no intervalo de 0 a 100:

| Evento observado | Alteração |
|---|---:|
| Resposta correta sem dica | +40 |
| Resposta correta após uma dica | +25 |
| Resposta correta após duas ou mais dicas | +15 |
| Resposta parcialmente correta | +15 |
| Erro após tentativa sem dica | -10 |
| Erro após dica ou tentativa adicional | -5 |
| Pedido de explicação ou nova tentativa | 0 |
| Limite mínimo e máximo | 0 a 100 |

Os valores foram revistos (D-028): como cada conceito do MVP tem só 2 ou 3 atividades
distintas (D-018), acertar sem dica todas as atividades disponíveis já deve alcançar o
limiar de domínio (80), sem depender de repetir as mesmas poucas perguntas em um segundo
bloco inteiro.

Um conceito com pontuação abaixo de 50 será considerado **não pronto** para liberar
conteúdos dependentes. Entre 50 e 79, estará **em desenvolvimento**. A partir de 80,
será considerado **apto para avançar**; para liberar um conceito, todos os seus
pré-requisitos diretos também deverão estar em pelo menos 70. O tutor continuará podendo
recomendar revisão mesmo depois da liberação, caso surjam erros recorrentes.

Limitações conhecidas: a regra não mede esquecimento ao longo do tempo, pode contar um
acerto por tentativa ou chute como evidência positiva e trata atividades com dificuldades
diferentes de forma simplificada. A pontuação não deve ser interpretada como uma medição
psicométrica precisa; ela serve para orientar a próxima atividade dentro do protótipo.

### 4.5 Transparência e controle

O estudante deverá receber explicações compreensíveis sobre:

- o motivo de uma recomendação;
- o conceito que precisa ser revisado;
- como uma dica ou resposta contribuiu para a avaliação;
- como retomar uma atividade ou corrigir um entendimento.

### 4.6 Modelo aberto do aprendiz (Open Learner Model)

O ITS adotará um **Open Learner Model (OLM)** simples, visível e interativo: o estudante
poderá consultar no mapa os conceitos já percorridos, seus estados e as estimativas de
domínio; na barra, acompanhar a pontuação do conceito atual; e, após uma resposta, ver qual
evidência alterou essa estimativa. Ao selecionar um conceito, também poderá conferir seus
pré-requisitos e o que falta para avançar. O resumo da sessão mostra as mudanças de
pontuação e os conceitos liberados.

Essa abordagem operacionaliza a **metacognição** (Flavell) e a **autorregulação da
aprendizagem — SRL** (Zimmerman): as visualizações ajudam o estudante a monitorar o que
estima saber, reconhecer lacunas e decidir se continua estudando ou inicia o questionário.
Relaciona-se ao laço externo (planejar o próximo passo) e ao interno (monitorar o resultado
de cada tentativa). No primeiro ciclo, o modelo é transparente, mas não negociável: o
estudante pode inspecionar as estimativas e suas evidências, mas não editar diretamente a
pontuação.

Referências para esta abordagem: Bull e Kay (2016), [*Introducing learning visualisations
and metacognitive support in a persuadable open learner model*](https://doi.org/10.1145/2883851.2883853);
Flavell (1979), [*Metacognition and cognitive monitoring*](https://doi.org/10.1037/0003-066X.34.10.906);
Zimmerman (2002), [*Becoming a Self-Regulated Learner: An Overview*](https://doi.org/10.1207/s15430421tip4102_2).

Para reduzir sobrecarga e ansiedade, o mapa da sessão mostra a vizinhança do conceito atual
por padrão; o mapa completo fica disponível sob demanda. As pontuações são chamadas de
estimativas, nunca de notas ou diagnósticos, e o feedback explica como cada resposta afetou
o modelo. Uma pontuação baixa não impede o estudante de continuar praticando o conceito já
liberado.

Esta é uma **abordagem de transparência do modelo do aluno**, não uma quarta teoria para a
contagem exigida pelo enunciado. Ela complementa as três inspirações da seção 5.1 e os
princípios de metacognição e agência já descritos.

## 5. Modelo pedagógico

O modelo pedagógico define como o ITS transforma evidências do modelo do aluno em intervenções de ensino.

As escolhas pedagógicas devem ser ligadas a funcionalidades concretas. Na versão final do
pré-projeto, selecionar três ideias teóricas da psicopedagogia e registrar, para cada uma:

- qual comportamento do tutor ela orienta;
- qual funcionalidade do ITS ela justifica;
- como aparece no laço externo (o que ensinar a seguir) ou no laço interno (como ajudar
  dentro de um exercício);
- em qual especificação, regra ou prompt essa ideia será refletida;
- qual é a referência bibliográfica.

### 5.1 Inspirações teóricas e funcionalidades

As três inspirações abaixo foram selecionadas a partir do material
[`BaseTeoricaAulas/2 - Introdução a Teorias da Psicopedagogia.pdf`](./BaseTeoricaAulas/2%20-%20Introdu%C3%A7%C3%A3o%20a%20Teorias%20da%20Psicopedagogia.pdf):

| Teoria ou ideia | Aplicação no ITS | Laço |
|---|---|---|
| Cognitivismo e teoria da carga cognitiva (George Miller/John Sweller) | Apresentar um comando ou transformação por vez, reduzir informações visuais desnecessárias e usar o grafo para organizar os pré-requisitos | Externo e interno |
| Construtivismo e metodologias ativas (Jean Piaget/Seymour Papert) | Propor problemas de versionamento para o estudante escolher e executar comandos, tratando erros como oportunidade de revisão | Interno |
| Sociointeracionismo e Zona de Desenvolvimento Proximal (Vygotsky) | Oferecer dicas graduais e explicações contextualizadas, funcionando como mediador entre o que o estudante faz sozinho e o que consegue fazer com ajuda | Interno |

O OLM é aplicado transversalmente a essas três inspirações. O mapa e as barras tornam o
estado de aprendizagem observável; os motivos das recomendações e o feedback mostram como
as evidências são interpretadas; e a decisão do estudante de continuar estudando ou iniciar
o questionário apoia o monitoramento e o planejamento da própria aprendizagem.

Essas escolhas justificam funcionalidades concretas: grafo progressivo, simulador de
terminal, feedback após cada tentativa, dicas graduais e recomendação de revisão de
pré-requisitos. A aprendizagem para o domínio, também apresentada no material de aula,
será usada como estratégia de controle de avanço, mas não contará como uma quarta teoria
obrigatória: o limiar de 80 e a exigência de pré-requisitos atendem a essa função.
As referências bibliográficas completas serão registradas na versão final do pré-projeto.

### 5.2 Princípios pedagógicos iniciais

- **Aprendizagem ativa:** o estudante deve produzir respostas, não apenas consumir explicações.
- **Feedback formativo:** o feedback deve ajudar a avançar, sem limitar-se a informar certo ou errado.
- **Dicas graduais:** oferecer apoio em etapas, preservando a oportunidade de raciocínio autônomo.
- **Pré-requisitos:** revisar conceitos necessários antes de insistir em um conteúdo dependente.
- **Adaptação:** variar a atividade, a explicação ou o nível de suporte conforme as evidências.
- **Visualização interativa:** representar visualmente as mudanças causadas pelos comandos,
  como criação de branches, commits, merges e worktrees.
- **Metacognição:** quando adequado, incentivar o estudante a explicar seu raciocínio e refletir sobre seus erros.
- **Agência do estudante:** permitir solicitar ajuda, revisar e tentar novamente.
- **Modelo aberto do aprendiz (OLM):** mostrar estimativas por conceito, estados, pré-requisitos e motivos de atualização em linguagem acessível, apoiando a autorregulação sem tratar estimativas como notas.

### 5.3 Ciclo pedagógico

O ciclo esperado é:

```text
Diagnosticar → Propor atividade → Observar evidência → Interpretar
     ↑                                                  ↓
     └────── Revisar conceito ← Intervir ← Feedback ───┘
```

### 5.4 Tipos de intervenção

As intervenções candidatas são:

1. nova tentativa com feedback;
2. dica curta;
3. dica intermediária com um passo do raciocínio;
4. exemplo resolvido;
5. explicação de um pré-requisito;
6. atividade de prática adicional;
7. desafio de consolidação.

A ordem, os critérios e os limites de cada intervenção deverão ser especificados por regras observáveis.

As atividades práticas deverão, sempre que possível, combinar:

1. uma situação ou objetivo de versionamento;
2. a escolha ou escrita de um comando;
3. a execução simulada ou controlada;
4. a atualização visual do grafo, do histórico ou das worktrees;
5. uma explicação do efeito produzido.

### 5.5 Critérios de adaptação

O ITS deverá considerar, no mínimo:

- domínio estimado do conceito;
- quantidade e natureza dos erros;
- tentativas consecutivas sem progresso;
- dependência de dicas;
- pré-requisitos ainda frágeis;
- possibilidade de oferecer uma atividade de dificuldade adequada.

### 5.6 Segurança pedagógica

O sistema não deve:

- apresentar uma estimativa como diagnóstico;
- substituir o professor em decisões de alto impacto;
- punir tentativas ou pedidos de ajuda;
- criar feedback humilhante, ambíguo ou excessivamente confiante;
- esconder do estudante a possibilidade de revisar a recomendação.

## 6. Usuários e responsabilidades

| Usuário | Necessidade principal | Responsabilidade no sistema |
|---|---|---|
| Estudante | Aprender e receber orientação | Interagir, responder, pedir ajuda e revisar |
| Professor | Acompanhar evidências de aprendizagem | Interpretar dados e ajustar a prática pedagógica |
| Equipe do projeto | Validar a hipótese do ITS | Definir domínio, especificar, implementar e avaliar |

### 6.1 Divisão do trabalho

O grupo é formado por três desenvolvedores. Os integrantes não serão identificados por
nome no pré-projeto. Todos atuarão como desenvolvedores full-stack conforme a necessidade,
usando SDD para transformar decisões em especificações e incrementos implementáveis.
As responsabilidades serão distribuídas por capacidade e poderão alternar entre os
integrantes:

| Integrante | Responsabilidade principal | Entregas |
|---|---|---|
| Grupo de três Devs | Modelo de domínio e grafo | Grafo, conceitos e fontes |
| Grupo de três Devs | Modelo de aluno e testes | Pontuação, regras e cenários |
| Grupo de três Devs | Interface e comportamento do tutor | Terminal simulado e visualizações |
| Grupo de três Devs | Integração, repositório e apresentação | Integração, revisão e demonstração |

Serão feitas em conjunto a revisão do grafo, a revisão das especificações SDD, a integração
das capacidades e a preparação da apresentação. O grupo também deverá testar o ITS com
pessoas de fora da equipe, quando isso for viável no prazo.

## 7. Escopo inicial e fora de escopo

### No escopo

- um único domínio educacional bem delimitado;
- um fluxo de estudo com atividades e feedback;
- um modelo de aluno mínimo e explicável;
- adaptação baseada em regras ou modelo explicitamente documentado;
- registro de evidências necessárias para avaliação;
- critérios de sucesso definidos antes dos testes.

### Fora de escopo no primeiro ciclo

- plataforma educacional completa;
- aplicação móvel nativa;
- reconhecimento de emoções;
- tutor universal para qualquer disciplina;
- decisões automatizadas de aprovação;
- coleta de dados não necessários;
- garantia de aprendizagem apenas pela interação com o sistema.

O terminal será um **simulador didático**: as atividades apresentarão questões e práticas
controladas, atualizarão um estado visual de repositório e explicarão o efeito dos comandos.
Não será executado código ou comando diretamente no computador do estudante. O protótipo
será avaliado inicialmente em uma sessão de até 25 minutos; persistência entre sessões e
banco de dados permanecem fora do primeiro ciclo.

## 7.1 Fluxo de uso inicial

Uma sessão típica terá oito passos:

1. o estudante abre o ITS e visualiza seu progresso no grafo;
2. o tutor identifica o próximo conceito disponível pelos pré-requisitos;
3. o estudante lê uma explicação curta e observa o estado inicial do repositório simulado;
4. o sistema apresenta uma questão ou tarefa prática;
5. o estudante escreve ou seleciona um comando no terminal simulado;
6. o ITS atualiza visualmente commits, branches, merges ou worktrees;
7. o tutor avalia a resposta, atualiza a pontuação e oferece feedback ou uma dica;
8. o estudante tenta novamente, revisa um pré-requisito ou avança para o próximo conceito.

## 8. Hipóteses e perguntas de inception

### Hipóteses

- Um domínio menor permitirá feedback mais específico.
- O acompanhamento por conceito será mais útil do que uma pontuação única.
- Dicas graduais ajudarão o estudante a corrigir erros sem retirar sua autonomia.
- Explicações sobre as recomendações aumentarão a confiança e a possibilidade de revisão.
- A representação visual do efeito dos comandos ajudará o estudante a construir um modelo
  mental do versionamento.
- Associar `git worktree` a uma visualização de múltiplas árvores de trabalho tornará um
  conceito menos intuitivo mais compreensível.

### Perguntas a responder

1. Qual fonte bibliográfica específica será registrada para cada conceito?
2. Quais conceitos e pré-requisitos precisam ser ajustados após a revisão do grafo?
4. Como será definido o domínio de um conceito?
5. Qual evidência será suficiente para alterar o estado do modelo do aluno?
6. Quais intervenções são pedagógica e tecnicamente viáveis?
7. Como o professor poderá revisar ou contestar uma recomendação?
8. Quais dados serão coletados, por quanto tempo e com qual finalidade?
9. Como avaliaremos aprendizagem, usabilidade e qualidade das recomendações?
10. Quais telas ou elementos visuais precisam ser detalhados na especificação?
11. Como representar visualmente branches, commits, merges, worktrees e o estado atual do
    repositório?

## 9. Critérios de sucesso do pré-projeto

O briefing estará pronto para virar especificação quando:

- o domínio e o público-alvo estiverem definidos;
- o mapa inicial de conceitos estiver documentado;
- o modelo do aluno tiver variáveis e regras de atualização explícitas;
- os três objetivos teóricos estiverem ligados a funcionalidades;
- o fluxo de uso estiver descrito em 5 a 8 passos;
- as intervenções pedagógicas tiverem critérios de entrada e saída;
- os limites éticos e de dados estiverem registrados;
- houver cenários de uso e critérios de aceitação testáveis;
- cada decisão relevante estiver vinculada a uma justificativa ou hipótese.

## 10. Registro de decisões

| ID | Decisão | Motivo | Status |
|---|---|---|---|
| D-001 | Não implementar antes de fechar a especificação inicial | Evitar que decisões implícitas do código substituam o design pedagógico | Confirmada |
| D-002 | Começar com um domínio delimitado | Permitir avaliação acadêmica viável | Confirmada |
| D-003 | Manter o modelo do aluno explicável | Apoiar transparência, avaliação e revisão pedagógica | Confirmada |
| D-004 | Definir o domínio como Git e versionamento e o público como pessoas com interesse em programação | Estabelecer um tema prático e relevante para o público do ITS | Confirmada |
| D-005 | Usar o EnunciadoDoProjeto.pdf como referência obrigatória | Garantir aderência aos requisitos da atividade | Confirmada |
| D-006 | Incluir `git worktree` como objetivo adicional de aprendizagem | Ensinar um recurso relevante para trabalhar com múltiplas árvores de trabalho | Confirmada |
| D-007 | Priorizar aprendizagem visual e interativa | Relacionar cada comando a uma representação observável da mudança no versionamento | Confirmada |
| D-008 | Usar um terminal simulado com questões e práticas controladas | Ensinar o efeito dos comandos sem executar ações no computador do estudante | Confirmada |
| D-009 | Adiar a decisão sobre banco de dados e persistência | Permitir que a equipe valide primeiro a experiência pedagógica | Confirmada |
| D-010 | Adotar 18 conceitos no primeiro grafo | Manter o domínio dentro do intervalo recomendado pelo enunciado | Confirmada |
| D-011 | Trabalhar com três Devs full-stack, sem identificação nominal | Permitir divisão flexível por capacidade e uso de SDD | Confirmada |
| D-012 | Definir o público entre 15 e 35 anos, com lógica básica, início em comandos e zero conhecimento de Git | Ajustar linguagem, dificuldade e duração das atividades | Confirmada |
| D-013 | Limitar uma sessão a 25 minutos | Manter o protótipo compatível com a demonstração e o escopo acadêmico | Confirmada |
| D-014 | Usar pontuação contínua de 0 a 100 por conceito, com avanço a partir de 80 e pré-requisitos a partir de 70 | Representar domínio de forma quantitativa, explicável e adaptativa | Confirmada |
| D-015 | Usar cognitivismo, construtivismo e sociointeracionismo como bases teóricas principais | Relacionar carga cognitiva, prática ativa e dicas graduais a funcionalidades do ITS | Confirmada |
| D-016 | Implementar o MVP em Next.js + TypeScript, executado inteiramente no navegador | Facilitar a construção do simulador e das visualizações e deixar aberto o caminho para um backend futuro, sem banco nem login no 1º ciclo | Confirmada |
| D-017 | Limitar o MVP a 13 dos 18 conceitos (fluxo local dos níveis 0–2, incluindo Branch) e ensinar só `git init` no conceito "`git init` e `git clone`" | Validar o ciclo completo do tutor e incluir a prática visual de branches. Divergência: o conceito depende de "Repositório remoto", que fica fora do MVP; `git clone` entra quando o remoto entrar | Substituída por D-033 |
| D-018 | Usar múltipla escolha nos conceitos introdutórios e digitação livre de comandos nos conceitos de comando | Reduzir a carga cognitiva no início e manter a prática ativa (construtivismo) quando o estudante passa a usar comandos | Confirmada |
| D-019 | Adotar o design system Ramo (`docs/design-system`) na aplicação, com as cinco telas de `docs/telas` como referência | Dar uma identidade visual consistente às telas e seguir as regras de movimento, voz e acessibilidade já definidas | Confirmada |
| D-020 | Organizar a prática em blocos de até 3 exercícios por conceito, voltando ao mapa ao fim de cada bloco | Dar pausas naturais na sessão, mostrar o progresso com frequência e seguir o fluxo dos protótipos | Confirmada |
| D-021 | Sugerir revisão após 3 erros seguidos, do pré-requisito direto de menor pontuação; o estudante faz 1 atividade dele e volta ao mesmo exercício | Diverge da spec 04 original (2 erros, só pré-requisito abaixo de 80 e seleção normal depois). Com a seleção normal, o estudante ficava preso no pré-requisito até 80; e, como os blocos seguem o caminho, os pré-requisitos já estão em 80 ou mais, então a condição "abaixo de 80" impedia a revisão de aparecer | Confirmada |
| D-022 | Transformar as áreas do Git num palco animado: caminho de cada comando, falha visível, chips de estado e "O que mudou" (spec 06) | Mostrar o efeito de cada comando sem depender da saída do terminal, reforçando a aprendizagem visual (D-007). Inspirado em visualizações didáticas em passos, adaptado ao Ramo | Proposta |
| D-023 | Limitar o ensino do agente à etapa atual e permitir revisão de etapas anteriores; só abrir o questionário quando o estudante escolher | Preservar a progressão por pré-requisitos, apoiar revisão sem trocar a atividade atual e dar ao estudante controle sobre quando quer ser avaliado | Confirmada |
| D-024 | Manter o mapa do aluno à esquerda do chat, com "Fazer questionário" abaixo do mapa e a barra de domínio visível | Permitir acompanhar a posição no percurso e o resultado de cada tentativa sem sair da conversa | Confirmada |
| D-025 | Adotar um OLM transparente e somente para leitura, expondo estimativas por conceito, pré-requisitos e motivos das atualizações | Apoiar metacognição e autorregulação sem tratar pontuação como nota ou permitir edição manual no MVP | Confirmada |
| D-026 | Manter o questionário aberto ao avançar entre as questões | Evitar interromper o fluxo de avaliação após a primeira resposta e permitir que o estudante conclua a sequência no chat | Confirmada |
| D-027 | Destacar a aula oficial dentro do chat e oferecer "Seguir para o próximo tópico" quando o conceito alcançar 80 | Manter a identidade visual do Ramo na conversa e tornar explícita a transição após o critério de domínio | Confirmada |
| D-028 | Aumentar os valores da regra de atualização (acerto sem dica: 15→40; uma dica: 10→25; duas+ dicas e parcial: 5→15; erro sem dica: -5→-10; erro com dica: -2→-5) | Com 2 ou 3 atividades por conceito (D-018), a regra antiga exigia repetir as mesmas poucas perguntas por pelo menos dois blocos para chegar a 80; os novos valores fazem acertar sem dica todas as atividades disponíveis já alcançar o limiar de domínio | Confirmada |
| D-029 | Mover "Seguir para o próximo conceito" para a coluna do mapa (abaixo de "Fazer questionário"), visível a partir de 80; no questionário, "Próxima questão" continua no mesmo conceito. Substitui o botão do chat de D-027 | Quem já atingiu 80 pode querer responder mais questões (até 100); a troca de conceito deve ser uma escolha explícita e visível, não um efeito de "próxima questão" | Confirmada |
| D-030 | Mostrar um caderno passo a passo (a solução comando a comando, com a legenda de cada um) nas tarefas de terminal depois de 5 verificações sem acerto | Dar uma saída para quem trava numa simulação, sem revelar a solução antes de o estudante tentar e usar as dicas | Confirmada |
| D-031 | O estudante pode fechar e reabrir o questionário quando quiser (botão "Fechar questionário" abaixo do mapa); a atividade em andamento fica guardada. Ajusta D-026 | Autorregulação da aprendizagem (Zimmerman): quem aprende escolhe quando se avaliar e quando voltar à conversa, em vez de o questionário ficar aberto para sempre | Confirmada |
| D-032 | Com o pomodoro desativado, o tempo da sessão não é contado nem exibido; ao reativar, o relógio recomeça do zero (novo ciclo) | O relógio e o lembrete de pausa fazem parte do pomodoro, que é opcional | Confirmada |
| D-033 | Ensinar os 18 conceitos do grafo no MVP (acrescentando Repositório remoto, `git merge`, GitFlow, push/pull, `git worktree` e `git clone`), com o simulador estendido (merge sem conflitos, remoto simulado, worktrees) | Cobrir todos os objetivos de aprendizagem do briefing (§3.5), incluindo GitFlow e `git worktree`, e entregar o caminho completo ao estudante. Limitações: sem resolução de conflitos, sem tags nem `fetch`, remoto só com a branch de mesmo nome | Confirmada |
| D-034 | Usar a OpenAI (Responses API, `gpt-6-luna` com raciocínio `low`) como provedor padrão do chat tutor, mantendo a Gemini como alternativa escolhida por `TUTOR_PROVIDER` | A equipe tem créditos na OpenAI e o `gpt-6-luna` tem bom custo-benefício para respostas curtas de tutoria; a Gemini continua disponível pelo plano gratuito e para comparar os dois. O prompt, o material e as regras são os mesmos nos dois provedores | Confirmada |
| D-035 | Levar a conversa com o agente para um chat em botão flutuante (canto inferior direito, na prática e no Início); a aula guiada, o questionário e as dicas ficam na área principal. Ajusta D-024 e D-027 | O terminal e o palco animado não cabem dentro do chat; separar a conversa deixa a atividade com espaço e mantém o tutor sempre a um clique, sem interromper a leitura da aula | Confirmada |
| D-036 | Ao acertar uma questão com o conceito em 80 ou mais, perguntar no cartão da atividade se o estudante quer seguir para o próximo conceito ou continuar praticando; quem continua não é perguntado de novo no conceito. O botão da coluna do mapa (D-029) continua. Também: título "Etapa N - Nome" no topo da prática e "Fazer questionário" só no fim da aula guiada (sai da coluna do mapa, onde fica apenas "Fechar questionário"; ajusta D-024) | A escolha aparece onde o estudante acabou de acertar, sem depender de ele olhar a coluna do mapa; manter o botão do mapa evita que quem escolheu continuar fique sem como avançar | Confirmada |
| D-037 | Bloquear no servidor, de forma determinística, pedidos de gabarito no chat e respostas do modelo que entregam a resposta (letra certa, paráfrase da alternativa certa apontando para as opções ou comando exato da solução), enquanto a questão está aberta e sem acerto | Num teste real, o modelo recusava dizer a letra, mas, ao "ajudar a raciocinar", repetia quase literalmente a alternativa certa. Só o prompt não basta, e o servidor já conhece o gabarito. A paráfrase só conta quando aponta para as opções, porque explicar o conceito usa as mesmas palavras da alternativa certa | Confirmada |
