// Atividades do MVP (spec 04). Múltipla escolha nos conceitos introdutórios e tarefas de
// terminal nos conceitos de comando (D-018).
import type { ConceptId } from "@/domain/concepts";
import { replay, run } from "@/simulator/commands";
import { computeStatus, headSnapshot, type RepoState } from "@/simulator/repo";
import type { Activity, ChoiceActivity, CheckContext, Hints, TerminalActivity } from "./types";

// ---------------------------------------------------------------------------
// Auxiliares
// ---------------------------------------------------------------------------

type OptionSpec = readonly [text: string, feedback: string];

/** Cria uma atividade de múltipla escolha. `correct` é o índice da alternativa certa. */
function choice(
  id: string,
  conceptId: ConceptId,
  prompt: string,
  options: readonly OptionSpec[],
  correct: number,
  hints: Hints,
): ChoiceActivity {
  const ids = ["a", "b", "c", "d"];
  return {
    id,
    conceptId,
    kind: "choice",
    prompt,
    options: options.map(([text, feedback], i) => ({ id: ids[i], text, feedback })),
    correctOptionId: ids[correct],
    hints,
  };
}

/** Monta um estado inicial executando comandos no próprio simulador. */
const build = replay;

const normalize = (input: string) => input.trim().replace(/\s+/g, " ");

/** O estudante executou, sem erro, um comando que começa com `prefix`. */
const ran = (ctx: CheckContext, prefix: string) =>
  ctx.commands.some((c) => !c.error && normalize(c.input).startsWith(prefix));

const lastSuccessful = (ctx: CheckContext) => [...ctx.commands].reverse().find((c) => !c.error && c.input.trim() !== "");

/** O arquivo está na staging area com o mesmo conteúdo do diretório de trabalho. */
const stagedUpToDate = (s: RepoState, path: string) => path in s.index && s.index[path] === s.workingDir[path];

const nothingPending = (s: RepoState) => {
  const { modified, untracked } = computeStatus(s);
  return modified.length === 0 && untracked.length === 0;
};

const branchBase = build({ "README.md": "# Projeto" }, "git init", "git add .", 'git commit -m "Primeira versão"');
const branchCreated = run(branchBase, "git branch feature/login").state;
const branchWithCommit = build(
  { "README.md": "# Projeto" },
  "git init",
  "git add .",
  'git commit -m "Primeira versão"',
  "git branch feature/login",
  "git switch feature/login",
  "touch login.md",
  "git add login.md",
  'git commit -m "Adiciona tela de login"',
);

// ---------------------------------------------------------------------------
// Múltipla escolha
// ---------------------------------------------------------------------------

const CHOICE_ACTIVITIES: ChoiceActivity[] = [
  // Versionamento de código
  choice(
    "versionamento-1",
    "versionamento",
    "Qual destas situações é o melhor exemplo do problema que o versionamento de código resolve?",
    [
      ["Deixar o programa mais rápido.", "O desempenho depende do código. O versionamento registra as mudanças, não as otimiza."],
      ["Encontrar erros de sintaxe automaticamente.", "Isso é papel do compilador, do interpretador ou do editor."],
      [
        "Voltar o projeto para como ele estava antes de uma mudança que quebrou tudo.",
        "Isso mesmo: como cada versão fica registrada, dá para recuperar uma versão anterior.",
      ],
      ["Guardar apenas a versão mais recente dos arquivos.", "O versionamento guarda todas as versões, não só a última."],
    ],
    2,
    [
      "Pense no que significa ter \"versões\" de um projeto.",
      "O versionamento registra o histórico de mudanças dos arquivos.",
      "Com o histórico registrado, é possível recuperar uma versão anterior.",
    ],
  ),
  choice(
    "versionamento-2",
    "versionamento",
    "Ana e Bruno trabalham no mesmo projeto trocando arquivos por e-mail (projeto_final_v2_revisado.zip). Que problema o versionamento ajuda a evitar?",
    [
      [
        "Um sobrescrever o trabalho do outro sem perceber.",
        "Exato: o versionamento registra quem mudou o quê e ajuda a juntar o trabalho das duas pessoas.",
      ],
      ["O e-mail ficar lento por causa dos anexos.", "O tamanho dos anexos não é o problema central aqui."],
      ["Precisar escrever código.", "O código continua sendo escrito por eles; o versionamento organiza as mudanças."],
      ["Precisar testar o programa.", "Testes continuam necessários com ou sem versionamento."],
    ],
    0,
    [
      "O que pode dar errado quando duas pessoas editam cópias diferentes do mesmo arquivo?",
      "Pense no que acontece quando alguém salva a sua versão por cima da do colega.",
      "O versionamento registra cada mudança e quem a fez, evitando perder o trabalho de alguém.",
    ],
  ),
  choice(
    "versionamento-3",
    "versionamento",
    "Além do conteúdo dos arquivos, o que um sistema de versionamento registra em cada versão?",
    [
      ["A senha de quem fez a mudança.", "Senhas nunca devem ser registradas no histórico."],
      ["Só o tamanho dos arquivos.", "O tamanho sozinho não ajuda a entender a mudança."],
      ["Nada além dos arquivos.", "Sem autor, data e motivo, o histórico seria difícil de entender."],
      [
        "Quem fez a mudança, quando e uma mensagem explicando por quê.",
        "Isso: autor, data e mensagem tornam o histórico compreensível.",
      ],
    ],
    3,
    [
      "Imagine que você vai ler o histórico daqui a um ano. O que gostaria de saber?",
      "Você vai querer saber quem mudou, quando e com qual objetivo.",
      "A alternativa certa fala de autor, data e mensagem.",
    ],
  ),

  // Git
  choice(
    "git-1",
    "git",
    "Qual afirmação sobre Git e GitHub está correta?",
    [
      ["Git e GitHub são a mesma coisa.", "São coisas diferentes: um é a ferramenta, o outro é um serviço que hospeda repositórios."],
      [
        "Git é a ferramenta de versionamento; GitHub é um serviço on-line que hospeda repositórios Git.",
        "Correto. Dá para usar Git sem GitHub, e existem outros serviços parecidos.",
      ],
      ["O Git só funciona dentro do site do GitHub.", "O Git roda no seu computador, sem depender de nenhum site."],
      ["GitHub é uma linguagem de programação.", "GitHub não é uma linguagem; é uma plataforma on-line."],
    ],
    1,
    [
      "Um deles é um programa; o outro é um site.",
      "O Git roda no seu computador. O GitHub fica na internet.",
      "O GitHub hospeda repositórios criados com o Git.",
    ],
  ),
  choice(
    "git-2",
    "git",
    "Você está num avião, sem internet. Dá para criar commits com o Git?",
    [
      ["Não, o Git precisa de internet para qualquer comando.", "Só os comandos que falam com um repositório remoto precisam de rede."],
      ["Só se o repositório for privado.", "Ser privado ou público não muda o funcionamento local do Git."],
      ["Sim, mas só depois de instalar o GitHub Desktop.", "O Git funciona sozinho; nenhum programa extra é necessário."],
      [
        "Sim, porque o Git guarda o histórico completo no seu computador.",
        "Isso. Os commits ficam no repositório local e podem ser enviados depois.",
      ],
    ],
    3,
    [
      "Onde o Git guarda o histórico do projeto?",
      "O histórico fica numa pasta dentro do seu próprio projeto.",
      "Como tudo está no seu computador, criar commits não depende de rede.",
    ],
  ),
  choice(
    "git-3",
    "git",
    "O que significa dizer que o Git é um sistema de versionamento distribuído?",
    [
      [
        "Cada cópia do repositório tem o histórico completo do projeto.",
        "Exato: não existe uma cópia \"principal\" obrigatória; cada uma tem tudo.",
      ],
      ["Os arquivos ficam espalhados em pastas diferentes.", "\"Distribuído\" não fala da organização das pastas."],
      ["Só um servidor central guarda o histórico.", "Esse é o modelo centralizado, o oposto do Git."],
      ["O Git é distribuído gratuitamente.", "O Git é gratuito, mas \"distribuído\" se refere a onde o histórico fica."],
    ],
    0,
    [
      "Pense em onde o histórico fica guardado.",
      "Num sistema centralizado, só um servidor tem o histórico. E no Git?",
      "No Git, cada pessoa que tem o repositório tem o histórico inteiro.",
    ],
  ),

  // Repositório Git
  choice(
    "repositorio-git-1",
    "repositorio-git",
    "Onde o Git guarda o histórico (commits e configurações) de um repositório?",
    [
      ["No arquivo README.md.", "O README.md é um arquivo comum do projeto, que costuma descrevê-lo."],
      ["Sempre na nuvem do GitHub.", "O histórico fica no seu computador; o GitHub é opcional."],
      ["Na pasta oculta .git, dentro do projeto.", "Isso. É ali que ficam os commits e as configurações."],
      ["Na pasta Documentos do sistema.", "O histórico fica dentro do próprio projeto, não numa pasta do sistema."],
    ],
    2,
    [
      "É uma pasta que normalmente fica oculta.",
      "O nome da pasta começa com um ponto.",
      "A pasta se chama .git.",
    ],
  ),
  choice(
    "repositorio-git-2",
    "repositorio-git",
    "Alguém apagou a pasta .git de um projeto. O que acontece?",
    [
      ["Todos os arquivos do projeto são apagados.", "Os arquivos do projeto ficam fora da pasta .git e continuam lá."],
      [
        "Os arquivos atuais continuam, mas o histórico de versões é perdido.",
        "Exato: a pasta .git guarda o histórico; sem ela, sobram só os arquivos atuais.",
      ],
      ["Nada: o Git recria o histórico sozinho.", "O Git não tem como reconstruir um histórico apagado."],
      ["O projeto vira um repositório remoto.", "Apagar a pasta .git faz a pasta deixar de ser um repositório."],
    ],
    1,
    [
      "Pense no que fica dentro da pasta .git e no que fica fora dela.",
      "Os arquivos que você edita ficam fora da pasta .git.",
      "Sem a pasta .git, perde-se o histórico, mas não os arquivos atuais.",
    ],
  ),
  choice(
    "repositorio-git-3",
    "repositorio-git",
    "Qual destas pastas é um repositório Git?",
    [
      ["Qualquer pasta com arquivos de código.", "Ter código não basta: o Git precisa controlar o histórico da pasta."],
      ["Uma pasta com um arquivo chamado git.txt.", "O nome de um arquivo não transforma a pasta em repositório."],
      ["Uma pasta compactada em .zip.", "Um .zip é só um arquivo compactado, sem histórico de versões."],
      [
        "Uma pasta com os arquivos do projeto e uma subpasta .git.",
        "Correto: a pasta .git é o que faz dela um repositório.",
      ],
    ],
    3,
    [
      "O que o Git cria quando passa a controlar uma pasta?",
      "Lembre-se da pasta oculta que guarda o histórico.",
      "Um repositório tem uma subpasta .git.",
    ],
  ),

  // Repositório local
  choice(
    "repositorio-local-1",
    "repositorio-local",
    "O que é o repositório local?",
    [
      [
        "A cópia do repositório no seu computador, onde você edita arquivos e cria commits.",
        "Isso. É onde o trabalho do dia a dia acontece.",
      ],
      ["O repositório hospedado num servidor.", "Esse é o repositório remoto."],
      ["Uma pasta sem histórico.", "O repositório local tem o histórico completo, na pasta .git."],
      ["O repositório de outra pessoa da equipe.", "O repositório local é o que está na sua máquina."],
    ],
    0,
    [
      "\"Local\" quer dizer \"aqui\", na sua máquina.",
      "O oposto de local é remoto, que fica num servidor.",
      "É a cópia no seu computador, onde você cria commits.",
    ],
  ),
  choice(
    "repositorio-local-2",
    "repositorio-local",
    "Você criou um commit no seu repositório local. Seus colegas já conseguem ver esse commit?",
    [
      ["Sim, todo commit é publicado automaticamente.", "O Git não publica nada sozinho; enviar é uma ação separada."],
      ["Sim, se estiverem na mesma rede Wi-Fi.", "Estar na mesma rede não compartilha o repositório."],
      [
        "Ainda não: o commit está só no seu computador até ser enviado a um repositório remoto.",
        "Exato. Criar o commit e compartilhá-lo são passos diferentes.",
      ],
      ["Não, porque commits locais são apagados ao fechar o terminal.", "Os commits locais ficam guardados na pasta .git."],
    ],
    2,
    [
      "Onde o commit foi gravado?",
      "O commit está no repositório do seu computador.",
      "Para os colegas verem, ele precisaria ser enviado a um repositório remoto.",
    ],
  ),
  choice(
    "repositorio-local-3",
    "repositorio-local",
    "Qual destas ações acontece no repositório local, sem precisar de rede?",
    [
      ["Baixar as mudanças de um colega.", "Para isso é preciso falar com um repositório remoto."],
      ["Criar um commit.", "Correto. Criar commits é uma operação local."],
      ["Publicar o projeto no GitHub.", "Publicar exige enviar dados para um servidor."],
      ["Ver um projeto que está só no computador de outra pessoa.", "Sem acesso a uma cópia, não há como ver."],
    ],
    1,
    [
      "Procure a ação que não envolve outra máquina.",
      "Três alternativas envolvem um servidor ou outra pessoa.",
      "Criar um commit acontece só no seu computador.",
    ],
  ),

  // Diretório de trabalho
  choice(
    "diretorio-trabalho-1",
    "diretorio-trabalho",
    "Você editou o arquivo index.html e salvou no editor. Onde essa mudança está agora?",
    [
      ["Já no último commit.", "Salvar no editor não cria commit."],
      ["Na staging area.", "A mudança só vai para a staging area com git add."],
      ["No repositório remoto.", "Nada vai para o remoto sem um envio explícito."],
      ["Só no diretório de trabalho.", "Isso. Até você usar git add, a mudança está só no diretório de trabalho."],
    ],
    3,
    [
      "Você só salvou o arquivo; não usou nenhum comando Git.",
      "Sem comandos Git, a mudança não sai da pasta que você edita.",
      "A pasta que você edita é o diretório de trabalho.",
    ],
  ),
  choice(
    "diretorio-trabalho-2",
    "diretorio-trabalho",
    "Você criou um arquivo novo, notas.txt, dentro de um repositório. Como o Git o classifica antes de qualquer comando?",
    [
      ["Não rastreado (untracked).", "Correto: o Git vê o arquivo, mas ainda não acompanha suas versões."],
      ["Já incluído no último commit.", "Arquivos novos não entram no histórico sozinhos."],
      ["Preparado para commit (staged).", "Só fica preparado depois de git add."],
      ["Apagado.", "O arquivo continua na pasta normalmente."],
    ],
    0,
    [
      "O Git ainda não sabe nada sobre esse arquivo além de que ele existe.",
      "Arquivos que o Git ainda não acompanha têm um nome especial.",
      "O nome é \"não rastreado\" (untracked).",
    ],
  ),
  choice(
    "diretorio-trabalho-3",
    "diretorio-trabalho",
    "O que é o diretório de trabalho?",
    [
      ["A pasta oculta .git.", "A pasta .git guarda o histórico; você não edita arquivos ali."],
      ["A lista de commits do projeto.", "Isso é o histórico de commits."],
      ["A pasta com os arquivos do projeto que você vê e edita.", "Exato."],
      ["A área onde se monta o próximo commit.", "Essa é a staging area."],
    ],
    2,
    [
      "É onde você trabalha no dia a dia.",
      "Pense na pasta que você abre no editor de código.",
      "É a pasta com os arquivos que você vê e edita.",
    ],
  ),

  // Staging area
  choice(
    "staging-area-1",
    "staging-area",
    "Para que serve a staging area?",
    [
      ["Guardar o histórico de commits.", "O histórico é formado pelos commits, não pela staging area."],
      ["Escolher quais mudanças vão entrar no próximo commit.", "Isso. Ela é a área de preparação do próximo commit."],
      ["Enviar arquivos para o GitHub.", "Enviar para um remoto é outra etapa."],
      ["Desfazer commits.", "A staging area prepara commits; não os desfaz."],
    ],
    1,
    [
      "\"Staging\" lembra um palco onde algo é preparado antes de entrar em cena.",
      "Ela fica entre o diretório de trabalho e o commit.",
      "É onde você escolhe o que entra no próximo commit.",
    ],
  ),
  choice(
    "staging-area-2",
    "staging-area",
    "Você corrigiu um bug em login.js e começou um recurso novo em perfil.js. Quer gravar só a correção agora. O que a staging area permite?",
    [
      ["Nada: um commit sempre leva todos os arquivos modificados.", "Não é verdade: só entra no commit o que foi preparado."],
      ["Apagar perfil.js para não atrapalhar.", "Não é preciso apagar nada."],
      [
        "Preparar apenas login.js e gravar um commit só com a correção.",
        "Exato: cada commit pode conter só as mudanças relacionadas.",
      ],
      ["Gravar login.js direto no histórico, sem commit.", "Toda gravação no histórico é feita por um commit."],
    ],
    2,
    [
      "Você não precisa colocar todas as mudanças no mesmo commit.",
      "Você escolhe quais arquivos vão para a staging area.",
      "Prepare só login.js e faça o commit.",
    ],
  ),
  choice(
    "staging-area-3",
    "staging-area",
    "Qual é o caminho de uma mudança no Git?",
    [
      ["Commit → staging area → diretório de trabalho.", "Está ao contrário."],
      ["Staging area → diretório de trabalho → commit.", "A mudança começa onde você edita os arquivos."],
      ["Diretório de trabalho → commit → staging area.", "A staging area vem antes do commit."],
      ["Diretório de trabalho → staging area → commit (histórico).", "Correto: editar, preparar, gravar."],
    ],
    3,
    [
      "Onde a mudança começa?",
      "Ela começa no diretório de trabalho e termina no histórico.",
      "No meio do caminho fica a área de preparação.",
    ],
  ),

  // Commit
  choice(
    "commit-1",
    "commit",
    "O que um commit guarda?",
    [
      [
        "Uma fotografia do conteúdo preparado, com mensagem, autor, data e ligação com o commit anterior.",
        "Isso. O commit é um registro completo daquele momento.",
      ],
      ["Só os arquivos alterados desde ontem.", "O commit não tem nada a ver com o calendário."],
      ["Apenas a mensagem.", "A mensagem é só uma parte do commit."],
      [
        "Todo o diretório de trabalho, incluindo arquivos que não foram adicionados.",
        "Só entra no commit o que estava na staging area.",
      ],
    ],
    0,
    [
      "O commit é como uma fotografia. De quê?",
      "Ele fotografa o que estava na staging area.",
      "Além do conteúdo, ele guarda mensagem, autor, data e o commit anterior.",
    ],
  ),
  choice(
    "commit-2",
    "commit",
    "Qual destas é a melhor mensagem de commit?",
    [
      ["mudanças", "Genérica demais: não diz o que mudou."],
      ["asdfgh", "Não comunica nada a quem lê o histórico."],
      ["Corrige o cálculo do frete para pedidos acima de 10 kg", "Ótima: diz o que mudou e em qual situação."],
      ["commit final agora vai", "Não explica a mudança e provavelmente não será o último."],
    ],
    2,
    [
      "Quem vai ler essa mensagem daqui a meses?",
      "A mensagem deve explicar o que mudou.",
      "Prefira uma frase específica a uma palavra genérica.",
    ],
  ),
  choice(
    "commit-3",
    "commit",
    "Num commit, o que significa a1b2c3d?",
    [
      ["A senha do repositório.", "Repositórios Git não têm senha no commit."],
      ["O identificador (hash) do commit.", "Correto: cada commit tem um identificador único."],
      ["O nome da branch.", "Branches têm nomes como main; aquele código é do commit."],
      ["O nome do autor.", "O autor é registrado à parte, com nome e e-mail."],
    ],
    1,
    [
      "Parece um código aleatório, mas tem uma função.",
      "Cada commit precisa ser identificado de forma única.",
      "É o hash, o identificador do commit.",
    ],
  ),

  // Histórico de commits
  choice(
    "historico-1",
    "historico",
    "Como os commits se organizam no histórico?",
    [
      ["Em ordem alfabética das mensagens.", "A ordem é a da criação, não a alfabética."],
      ["Sem relação entre si.", "Cada commit sabe qual veio antes dele."],
      ["Cada commit aponta para o commit anterior, formando uma sequência.", "Isso. Essa ligação forma o histórico."],
      ["Cada commit substitui e apaga o anterior.", "Nenhum commit apaga outro; todos ficam no histórico."],
    ],
    2,
    [
      "Pense numa corrente.",
      "Cada commit guarda uma referência a outro commit.",
      "Cada commit aponta para o anterior.",
    ],
  ),
  choice(
    "historico-2",
    "historico",
    "No histórico, o que HEAD indica?",
    [
      ["O commit em que você está agora.", "Correto. Normalmente é o commit mais recente da branch atual."],
      ["O primeiro commit do projeto.", "O primeiro commit é a raiz (root-commit)."],
      ["O arquivo mais importante do projeto.", "HEAD aponta para um commit, não para um arquivo."],
      ["O repositório remoto.", "HEAD é local e indica onde você está."],
    ],
    0,
    [
      "\"Head\" é \"cabeça\" em inglês.",
      "Ele indica a sua posição atual no histórico.",
      "É o commit em que você está agora.",
    ],
  ),
  choice(
    "historico-3",
    "historico",
    "Para que serve consultar o histórico de commits?",
    [
      ["Deixar o programa mais rápido.", "O histórico não muda o desempenho do programa."],
      ["Apagar arquivos antigos.", "Consultar o histórico não apaga nada."],
      ["Ver os arquivos que ainda não foram rastreados.", "Isso se faz com git status."],
      [
        "Entender o que mudou, quando e por quê, e descobrir quando um problema surgiu.",
        "Isso. O histórico é a memória do projeto.",
      ],
    ],
    3,
    [
      "O histórico é a memória do projeto.",
      "Pense em investigar quando um bug apareceu.",
      "Ele mostra o que mudou, quando e por quê.",
    ],
  ),
];

// ---------------------------------------------------------------------------
// Tarefas de terminal
// ---------------------------------------------------------------------------

const TERMINAL_ACTIVITIES: TerminalActivity[] = [
  // git init
  {
    id: "git-init-1",
    conceptId: "git-init-clone",
    kind: "terminal",
    prompt: "Esta pasta tem um README.md, mas ainda não é um repositório Git. Transforme-a num repositório.",
    initialState: build({ "README.md": "# Meu projeto" }),
    checks: [{ description: "A pasta é um repositório Git", test: ({ state }) => state.initialized }],
    solution: ["git init"],
    hints: [
      "Que comando \"inicia\" um repositório?",
      "É git seguido de uma palavra em inglês que significa iniciar.",
      "Digite git init.",
    ],
  },
  {
    id: "git-init-2",
    conceptId: "git-init-clone",
    kind: "terminal",
    prompt:
      "Crie um repositório nesta pasta e depois use git status para confirmar que os arquivos ainda não estão rastreados.",
    initialState: build({ "index.html": "<h1>Olá</h1>", "style.css": "h1 { color: teal; }" }),
    checks: [
      { description: "A pasta é um repositório Git", test: ({ state }) => state.initialized },
      { description: "Você conferiu o estado com git status", test: (ctx) => ran(ctx, "git status") },
    ],
    solution: ["git init", "git status"],
    hints: [
      "São dois comandos: um para criar o repositório e outro para ver o estado.",
      "git status só funciona depois que o repositório existe.",
      "Digite git init e depois git status.",
    ],
  },

  // git status
  {
    id: "git-status-1",
    conceptId: "git-status",
    kind: "terminal",
    prompt:
      "Alguém mexeu neste repositório. Use git status para descobrir qual arquivo já rastreado foi modificado e prepare só ele para o próximo commit.",
    initialState: build(
      { "README.md": "# Loja", "app.js": "console.log('loja');" },
      "git init",
      "git add .",
      'git commit -m "primeiro commit"',
      "edit app.js",
      "touch rascunho.txt",
    ),
    checks: [
      { description: "Você conferiu o estado com git status", test: (ctx) => ran(ctx, "git status") },
      {
        description: "Só o arquivo modificado (app.js) foi preparado",
        test: ({ state }) => stagedUpToDate(state, "app.js") && !("rascunho.txt" in state.index),
      },
    ],
    solution: ["git status", "git add app.js"],
    hints: [
      "Comece olhando o estado com git status.",
      "Procure a seção \"Changes not staged for commit\": ali estão os arquivos rastreados que mudaram.",
      "O arquivo modificado é app.js. Use git add app.js.",
    ],
  },
  {
    id: "git-status-2",
    conceptId: "git-status",
    kind: "terminal",
    prompt:
      "Prepare todos os arquivos pendentes e termine conferindo com git status que não sobrou nada modificado nem não rastreado.",
    initialState: build(
      { "README.md": "# Blog" },
      "git init",
      "git add .",
      'git commit -m "primeiro commit"',
      "edit README.md",
      "touch post.md",
    ),
    checks: [
      { description: "Nenhum arquivo modificado ou não rastreado ficou de fora", test: ({ state }) => nothingPending(state) },
      {
        description: "O último comando foi git status, para conferir o resultado",
        test: (ctx) => normalize(lastSuccessful(ctx)?.input ?? "").startsWith("git status"),
      },
    ],
    solution: ["git status", "git add .", "git status"],
    hints: [
      "Veja primeiro o que está pendente com git status.",
      "Há um arquivo modificado e um não rastreado. git add . prepara os dois.",
      "Digite git add . e depois git status.",
    ],
  },

  // git add
  {
    id: "git-add-1",
    conceptId: "git-add",
    kind: "terminal",
    prompt: "Prepare apenas o arquivo index.html para o próximo commit.",
    initialState: build({ "index.html": "<h1>Portfólio</h1>", "style.css": "body { margin: 0; }" }, "git init"),
    checks: [
      {
        description: "Só index.html está na staging area",
        test: ({ state }) => stagedUpToDate(state, "index.html") && !("style.css" in state.index),
      },
    ],
    solution: ["git add index.html"],
    hints: [
      "Você quer preparar um arquivo específico, não todos.",
      "git add recebe o nome do arquivo.",
      "Digite git add index.html.",
    ],
  },
  {
    id: "git-add-2",
    conceptId: "git-add",
    kind: "terminal",
    prompt: "Prepare todos os arquivos desta pasta para o próximo commit.",
    initialState: build({ "a.txt": "A", "b.txt": "B", "c.txt": "C" }, "git init"),
    checks: [
      { description: "a.txt está na staging area", test: ({ state }) => stagedUpToDate(state, "a.txt") },
      { description: "b.txt está na staging area", test: ({ state }) => stagedUpToDate(state, "b.txt") },
      { description: "c.txt está na staging area", test: ({ state }) => stagedUpToDate(state, "c.txt") },
    ],
    solution: ["git add ."],
    hints: [
      "Dá para adicionar um por um, mas existe um atalho.",
      "O ponto (.) representa a pasta atual inteira.",
      "Digite git add .",
    ],
  },
  {
    id: "git-add-3",
    conceptId: "git-add",
    kind: "terminal",
    prompt:
      "O README.md foi preparado, mas depois alguém o editou de novo. Garanta que a versão mais recente vá para o próximo commit.",
    initialState: build({ "README.md": "# Receitas" }, "git init", "git add README.md", "edit README.md"),
    checks: [
      {
        description: "A staging area tem a versão mais recente do README.md",
        test: ({ state }) => stagedUpToDate(state, "README.md"),
      },
    ],
    solution: ["git add README.md"],
    hints: [
      "Use git status: o README.md aparece em duas seções. Por quê?",
      "A staging area guarda a versão do momento do git add, não a atual.",
      "Rode git add README.md de novo.",
    ],
  },

  // git commit
  {
    id: "git-commit-1",
    conceptId: "git-commit",
    kind: "terminal",
    prompt: "O README.md já está preparado. Grave o primeiro commit do projeto, com uma mensagem.",
    initialState: build({ "README.md": "# Agenda" }, "git init", "git add README.md"),
    checks: [
      { description: "Existe um commit no histórico", test: ({ state }) => state.commits.length >= 1 },
      { description: "O README.md está no commit", test: ({ state }) => "README.md" in headSnapshot(state) },
    ],
    solution: ['git commit -m "Adiciona README"'],
    hints: [
      "O arquivo já está preparado; falta gravá-lo.",
      "O comando é git commit, e ele precisa de uma mensagem com -m.",
      'Digite git commit -m "Adiciona README".',
    ],
  },
  {
    id: "git-commit-2",
    conceptId: "git-commit",
    kind: "terminal",
    prompt: "Grave um commit que contenha apenas app.js. O teste.js ainda não está pronto.",
    initialState: build({ "app.js": "export const soma = (a, b) => a + b;", "teste.js": "// TODO" }, "git init"),
    checks: [
      { description: "Existe um commit no histórico", test: ({ state }) => state.commits.length >= 1 },
      {
        description: "O commit contém app.js e não contém teste.js",
        test: ({ state }) => {
          const head = headSnapshot(state);
          return "app.js" in head && !("teste.js" in head);
        },
      },
    ],
    solution: ["git add app.js", 'git commit -m "Adiciona função soma"'],
    hints: [
      "O commit leva o que estiver na staging area.",
      "Prepare só o app.js antes de fazer o commit.",
      'Digite git add app.js e depois git commit -m "Adiciona função soma".',
    ],
  },
  {
    id: "git-commit-3",
    conceptId: "git-commit",
    kind: "terminal",
    prompt:
      "Você melhorou o README.md. Grave essa mudança como o segundo commit do projeto e confira o histórico com git log.",
    initialState: build({ "README.md": "# Jogo" }, "git init", "git add .", 'git commit -m "primeiro commit"', "edit README.md"),
    checks: [
      { description: "Existem dois commits", test: ({ state }) => state.commits.length >= 2 },
      {
        description: "O último commit tem a versão nova do README.md",
        test: ({ state }) => headSnapshot(state)["README.md"] === state.workingDir["README.md"],
      },
      { description: "Você conferiu o histórico com git log", test: (ctx) => ran(ctx, "git log") },
    ],
    solution: ["git add README.md", 'git commit -m "Melhora o README"', "git log"],
    hints: [
      "Lembre-se do caminho: preparar, depois gravar.",
      "A mudança precisa passar por git add antes do git commit.",
      'Digite git add README.md, git commit -m "Melhora o README" e git log.',
    ],
  },
  // Branch: criar um ponteiro, trabalhar nele e comparar com main.
  {
    id: "branch-1",
    conceptId: "branch",
    kind: "terminal",
    prompt: "Crie a branch feature/login a partir do commit atual. Depois rode git branch e observe que a branch nova aponta para o mesmo commit, mas o HEAD continua em main.",
    initialState: branchBase,
    checks: [
      { description: "A branch feature/login foi criada", test: ({ state }) => "feature/login" in state.branches },
      { description: "As duas branches apontam para o mesmo commit", test: ({ state }) => state.branches["feature/login"] === state.branches.main },
      { description: "O HEAD continuou em main", test: ({ state }) => state.head === "main" },
      { description: "O estudante listou os ponteiros com git branch", test: (ctx) => ran(ctx, "git branch") },
    ],
    solution: ["git branch feature/login", "git branch"],
    hints: [
      "Uma branch nova começa no commit em que você está.",
      "Use git branch seguido do nome feature/login.",
      "Digite git branch feature/login e depois git branch para listar os ponteiros.",
    ],
  },
  {
    id: "branch-2",
    conceptId: "branch",
    kind: "terminal",
    prompt: "Mude para feature/login, crie login.md, prepare o arquivo e grave um commit. Veja no grafo que só o ponteiro da branch feature avançou.",
    initialState: branchCreated,
    checks: [
      { description: "O HEAD está em feature/login", test: ({ state }) => state.head === "feature/login" },
      { description: "O novo commit foi criado na branch feature/login", test: ({ state }) => state.commits.at(-1)?.branch === "feature/login" },
      { description: "main manteve o commit anterior", test: ({ state }) => state.branches.main === branchBase.branches.main },
      { description: "login.md entrou no commit da feature", test: ({ state }) => "login.md" in headSnapshot(state) },
    ],
    solution: ["git switch feature/login", "touch login.md", "git add login.md", 'git commit -m "Adiciona tela de login"'],
    hints: [
      "Antes de criar o commit, confira em qual branch o HEAD está.",
      "Troque para feature/login; depois crie e prepare login.md.",
      'Use git switch feature/login, touch login.md, git add login.md e git commit -m "Adiciona tela de login".',
    ],
  },
  {
    id: "branch-3",
    conceptId: "branch",
    kind: "terminal",
    prompt: "Volte para main. Liste as branches e consulte git log --oneline --all. Compare os ponteiros: o commit de login deve continuar só em feature/login.",
    initialState: branchWithCommit,
    checks: [
      { description: "O HEAD voltou para main", test: ({ state }) => state.head === "main" },
      { description: "As duas branches apontam para commits diferentes", test: ({ state }) => Boolean(state.branches.main && state.branches["feature/login"] && state.branches.main !== state.branches["feature/login"]) },
      { description: "O estudante listou as branches", test: (ctx) => ran(ctx, "git branch") },
      { description: "O estudante consultou todo o histórico", test: (ctx) => ran(ctx, "git log --oneline --all") },
    ],
    solution: ["git switch main", "git branch", "git log --oneline --all"],
    hints: [
      "O comando de troca não apaga nem move o ponteiro da feature.",
      "Mude para main, liste os ponteiros e peça ao log todas as branches.",
      "Digite git switch main, git branch e git log --oneline --all.",
    ],
  },
];

export const ACTIVITIES: readonly Activity[] = [...CHOICE_ACTIVITIES, ...TERMINAL_ACTIVITIES];

const ACTIVITY_BY_ID = new Map(ACTIVITIES.map((a) => [a.id, a]));

export function getActivity(id: string): Activity {
  const activity = ACTIVITY_BY_ID.get(id);
  if (!activity) throw new Error(`Atividade desconhecida: ${id}`);
  return activity;
}

export function activitiesFor(conceptId: ConceptId): Activity[] {
  return ACTIVITIES.filter((a) => a.conceptId === conceptId);
}
