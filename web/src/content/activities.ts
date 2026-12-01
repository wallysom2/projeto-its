// Atividades do MVP (spec 04). Múltipla escolha nos conceitos introdutórios e tarefas de
// terminal nos conceitos de comando (D-018).
import type { ConceptId } from "@/domain/concepts";
import { replay, replayFrom, run } from "@/simulator/commands";
import { computeStatus, emptyRepo, headSnapshot, hostRepo, type RepoState } from "@/simulator/repo";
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

const REMOTE_URL = "https://github.com/ramo/projeto.git";

/** Conteúdo (snapshot) do commit mais recente de uma branch. */
const tipFiles = (s: RepoState, branch: string) => s.commits.find((c) => c.id === s.branches[branch])?.snapshot ?? {};
const hasMerge = (s: RepoState) => s.commits.some((c) => c.mergeParentId !== undefined);

/** main com um commit e a branch `name` um commit à frente, com o HEAD em main. */
const featureAhead = (name: string, file: string, message: string) =>
  build({ "README.md": "# Projeto" }, "git init", "git add .", 'git commit -m "Primeira versão"', `git switch -c ${name}`, `touch ${file}`, `git add ${file}`, `git commit -m "${message}"`, "git switch main");

/** Projeto local já enviado ao remoto, depois a colega envia um commit que o local ainda não tem. */
const linkedBehind = (() => {
  const linked = replayFrom({ ...branchBase, hosted: {} }, `git remote add origin ${REMOTE_URL}`, "git push -u origin main");
  const colleague = replayFrom(linked, "touch contato.md", "git add contato.md", 'git commit -m "Adiciona a página de contato"', "git push");
  return { ...linked, hosted: colleague.hosted };
})();

/** Pasta vazia, com o projeto já publicado no remoto. */
const cloneStart: RepoState = {
  ...emptyRepo(),
  hosted: { [REMOTE_URL]: hostRepo(REMOTE_URL, build({ "README.md": "# Projeto", "app.js": "console.log('oi');" }, "git init", "git add .", 'git commit -m "Primeira versão"')) },
};

/** A correção do hotfix já entrou em main, mas ainda não em develop. */
const hotfixOnlyInMain = build(
  { "README.md": "# Projeto" },
  "git init",
  "git add .",
  'git commit -m "Primeira versão"',
  "git switch -c develop",
  "touch nova.md",
  "git add nova.md",
  'git commit -m "Nova funcionalidade em andamento"',
  "git switch main",
  "git switch -c hotfix/erro-login",
  "touch corrige.md",
  "git add corrige.md",
  'git commit -m "Corrige erro de login"',
  "git switch main",
  "git merge --no-ff hotfix/erro-login",
);

const worktreeBase = replayFrom(branchBase, "git worktree add ../projeto-hotfix -b hotfix");
const worktreeFixed = replayFrom(worktreeBase, "cd ../projeto-hotfix", "touch corrige.md", "git add corrige.md", 'git commit -m "Corrige o bug"', "cd ../projeto");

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

  // Repositório remoto
  choice(
    "repositorio-remoto-1",
    "repositorio-remoto",
    "O que é um repositório remoto?",
    [
      ["A pasta .git que fica dentro do seu projeto.", "Essa é a parte local do repositório, no seu computador."],
      ["Uma cópia do projeto que só funciona sem internet.", "O remoto fica justamente em outro lugar, acessado pela internet ou pela rede."],
      [
        "Uma cópia do repositório hospedada em outro lugar, como o GitHub, que a equipe compartilha.",
        "Isso: o remoto é uma cópia do histórico guardada num servidor, de onde todos enviam e recebem commits.",
      ],
      ["Uma branch especial chamada origin.", "origin é o apelido do remoto, não uma branch. As branches existem dentro dele."],
    ],
    2,
    [
      "Pense em onde os outros membros da equipe conseguem acessar o projeto.",
      "O remoto não está no seu computador: ele fica num servidor.",
      "A alternativa certa fala em uma cópia hospedada em outro lugar, como o GitHub.",
    ],
  ),
  choice(
    "repositorio-remoto-2",
    "repositorio-remoto",
    "Para que serve o repositório remoto?",
    [
      [
        "Compartilhar commits com outras pessoas e manter uma cópia do projeto fora do seu computador.",
        "Exato: ele é o ponto de encontro da equipe e também uma cópia de segurança do histórico.",
      ],
      ["Deixar o git commit mais rápido.", "O commit é uma operação local e não depende do remoto."],
      ["Substituir a staging area.", "A staging area continua existindo no seu computador, antes do commit."],
      ["Apagar commits antigos para economizar espaço.", "O remoto guarda o histórico, não o apaga."],
    ],
    0,
    [
      "O que acontece com o seu trabalho se o seu computador quebrar?",
      "Duas pessoas precisam receber os commits uma da outra.",
      "A alternativa certa fala em compartilhar commits e guardar uma cópia fora do seu computador.",
    ],
  ),
  choice(
    "repositorio-remoto-3",
    "repositorio-remoto",
    "Você fez um commit no seu computador, mas ainda não enviou. Sua colega, que usa o mesmo remoto, consegue ver esse commit?",
    [
      ["Sim, o commit aparece para todos assim que é criado.", "O commit nasce só no repositório local. Os outros não veem nada ainda."],
      ["Não, o commit só chega ao remoto quando você o envia.", "Correto: commit é local; enviar (push) é o passo que leva o commit ao remoto."],
      ["Sim, mas só se ela abrir o GitHub.", "O GitHub só mostra o que foi enviado ao remoto."],
      ["Não, e nunca vai ver, porque commits são sempre privados.", "Depois de enviado, o commit passa a existir no remoto e outros podem recebê-lo."],
    ],
    1,
    [
      "Onde o commit é criado: no seu computador ou no servidor?",
      "Existem dois repositórios: o local e o remoto. O commit nasce em um deles.",
      "A alternativa certa diz que o commit só chega ao remoto quando você o envia.",
    ],
  ),

  // "O que acontece se...?": prever o resultado de um comando nos conceitos de comando
  choice(
    "git-init-clone-p1",
    "git-init-clone",
    "Esta pasta já é um repositório Git e tem 2 commits. Sem querer, você roda de novo:\n`$ git init`\nO que acontece?",
    [
      ["O histórico é apagado e o repositório recomeça vazio.", "Não: o git init num repositório existente não apaga nada. É um medo comum, mas o histórico continua intacto."],
      ["O Git avisa que o repositório foi reinicializado e nada se perde.", "Correto: aparece \"Reinitialized existing Git repository\" e os commits continuam lá. Rodar git init de novo é inofensivo."],
      ["O Git mostra um erro e bloqueia a pasta até você apagar a .git.", "Não há erro: o comando só confirma que o repositório já existia."],
      ["Cria um segundo repositório dentro do primeiro, com outra pasta .git.", "Não: uma pasta tem uma única .git. O comando reaproveita a que já existe."],
    ],
    1,
    [
      "Pense no que o git init cria e se ele precisa criar de novo algo que já existe.",
      "A pasta .git guarda o histórico. O comando só a cria quando ela ainda não existe.",
      "A alternativa certa fala em reinicializar um repositório existente, sem perder nada.",
    ],
  ),
  choice(
    "git-status-p1",
    "git-status",
    "Você acabou de criar um arquivo novo e nunca o adicionou ao Git:\n`$ touch notas.txt`\n`$ git status`\nEm qual seção o git status mostra o notas.txt?",
    [
      ["Changes to be committed", "Essa seção lista o que já está na staging area. O notas.txt nunca passou pelo git add."],
      ["Changes not staged for commit", "Essa seção é de arquivos que o Git já rastreia e que foram modificados. O notas.txt é novo."],
      ["Untracked files", "Correto: um arquivo novo, que o Git ainda não rastreia, fica em Untracked files até o primeiro git add."],
      ["Em nenhuma: o git status só mostra arquivos que já foram commitados.", "Ele mostra também os arquivos novos, em Untracked files, justamente para você não esquecer deles."],
    ],
    2,
    [
      "O Git ainda não conhece esse arquivo: ele nunca foi rastreado.",
      "Existe uma seção própria para arquivos que o Git ainda não acompanha.",
      "A alternativa certa fala em arquivos não rastreados (untracked).",
    ],
  ),
  choice(
    "git-add-p1",
    "git-add",
    "O README.md já foi commitado, mas você o editou depois. Há também um arquivo novo, estilo.css, que nunca foi adicionado. Você roda:\n`$ git add .`\nO que vai para a staging area?",
    [
      ["Só o README.md, porque o git add . só pega arquivos que já estão no histórico.", "Não: o ponto significa a pasta inteira, e isso inclui os arquivos novos."],
      ["Só o estilo.css, porque o README.md já foi commitado.", "Não: o README.md foi modificado depois do commit, então a versão nova também precisa ser preparada."],
      ["Nada: o git add . só marca os arquivos e a staging area só enche no git commit.", "Não: é o próprio git add que preenche a staging area. O commit só grava o que já está lá."],
      ["Os dois: a versão nova do README.md e o estilo.css.", "Correto: git add . prepara tudo o que mudou na pasta, arquivos modificados e arquivos novos."],
    ],
    3,
    [
      "O ponto (.) representa a pasta atual inteira, não só alguns arquivos.",
      "Pense nos dois tipos de mudança: arquivo modificado e arquivo novo. O git add . trata os dois.",
      "A alternativa certa inclui o README.md modificado e o arquivo novo.",
    ],
  ),
  choice(
    "git-commit-p1",
    "git-commit",
    "Você editou o app.js, mas ainda não rodou git add. Aí digita:\n`$ git commit -m 'Corrige o cálculo'`\nO que acontece?",
    [
      ["O commit é criado com a edição do app.js, porque o Git vê que o arquivo mudou.", "O Git só grava no commit o que está na staging area. Ver que o arquivo mudou não basta."],
      ["Nenhum commit é criado: o Git avisa que não há nada preparado e lembra do git add.", "Correto: sem nada na staging area não há o que gravar. O app.js está modificado, mas não foi adicionado."],
      ["O Git adiciona o app.js sozinho e cria o commit.", "Isso exigiria a opção -a, que não foi usada. Com -m sozinho, nada é adicionado."],
      ["Um commit vazio é criado, só com a mensagem.", "O Git recusa commit sem mudanças preparadas, a não ser que se force de propósito."],
    ],
    1,
    [
      "O commit leva o que estiver na staging area. O que você colocou lá?",
      "Editar um arquivo não o coloca na staging area; quem faz isso é o git add.",
      "A staging area está vazia, então o commit não tem o que gravar.",
    ],
  ),
  choice(
    "branch-p1",
    "branch",
    "Você está em main e cria uma branch, mas não troca para ela:\n`$ git branch feature/login`\n`$ touch login.md`\n`$ git add login.md`\n`$ git commit -m 'Adiciona login'`\nEm qual branch o commit é criado?",
    [
      ["Em main, porque git branch cria a branch mas o HEAD continua onde estava.", "Correto: o HEAD só muda com git switch. O commit avança o ponteiro da branch em que você está, a main."],
      ["Em feature/login, porque ela é a branch mais nova.", "Criar a branch não move o HEAD. Para ir até ela é preciso git switch (ou criá-la com git switch -c)."],
      ["Nas duas ao mesmo tempo, porque apontam para o mesmo commit.", "Um commit avança apenas o ponteiro da branch em que o HEAD está. A outra fica onde estava."],
      ["Em nenhuma: sem git switch o Git não deixa fazer commit.", "O Git deixa: você continua em main e o commit entra nela."],
    ],
    0,
    [
      "Qual comando muda o HEAD de branch: git branch ou git switch?",
      "git branch só cria o ponteiro; o HEAD continua na branch em que você estava.",
      "Como você nunca trocou de branch, o HEAD ainda está em main.",
    ],
  ),
  choice(
    "git-merge-p1",
    "git-merge",
    "A feature/login está um commit à frente de main (ela tem o login.md). Você está em feature/login e roda:\n`$ git merge main`\nO que acontece?",
    [
      ["A main recebe o login.md.", "O merge sempre traz commits PARA a branch atual. Quem receberia seria a feature/login, não a main."],
      ["Surge um conflito, porque as duas branches são diferentes.", "Conflito só aparece quando as duas mudam o mesmo trecho. Aqui a main não tem nada que a feature não tenha."],
      ["O Git avisa Already up to date: a main não tem commits novos para trazer.", "Correto: o merge traz os commits da outra branch para a atual, e a main não tem nada que a feature/login já não tenha."],
      ["Cria um commit de merge vazio ligando as duas branches.", "Não é criado commit: não há nada para juntar, então o Git só informa que já está atualizado."],
    ],
    2,
    [
      "O merge traz commits da branch indicada para a branch em que você está.",
      "Compare: a main tem algum commit que a feature/login não tenha?",
      "Se a outra branch não tem nada novo, o Git só avisa que já está atualizado.",
    ],
  ),
  choice(
    "gitflow-p1",
    "gitflow",
    "Você terminou a feature/busca, que ainda não passou por develop nem por uma release. Estando em main, roda:\n`$ git merge --no-ff feature/busca`\nO que isso causa no GitFlow?",
    [
      ["Nada de errado: no GitFlow as features entram direto em main.", "Não: em main ficam só as versões de produção. As features entram em develop."],
      ["A funcionalidade vai direto para main (produção), pulando develop e a release.", "Correto: o Git não impede, mas o fluxo foi quebrado: código não validado chega à produção e a develop fica sem a feature."],
      ["O Git recusa o merge, porque features só podem ser integradas em develop.", "O Git não conhece o GitFlow: ele é uma convenção da equipe. O comando funciona; o problema é do fluxo."],
      ["A develop é atualizada automaticamente com a feature.", "Nenhuma outra branch muda sozinha: o merge afeta só a branch em que você está (main)."],
    ],
    1,
    [
      "No GitFlow, a main guarda o que já está em produção.",
      "As features passam por develop antes de chegarem a main.",
      "O Git não impõe o GitFlow; o erro está em pular as etapas do fluxo.",
    ],
  ),
  choice(
    "sincronizacao-remoto-p1",
    "sincronizacao-remoto",
    "Você fez 1 commit local que ainda não enviou. Sua colega enviou outro commit ao remoto. Você roda:\n`$ git pull`\nO que acontece com o seu commit?",
    [
      ["Ele é apagado: o pull substitui o seu projeto pelo do remoto.", "O pull não apaga commits locais; ele traz os do remoto e junta com os seus."],
      ["O pull falha sempre que há um commit local ainda não enviado.", "Falha só se mudanças não commitadas atrapalharem. Com commits locais, o pull funciona e junta as duas linhas."],
      ["Ele é enviado ao remoto automaticamente, junto com o pull.", "O pull só traz commits. Para enviar o seu, é preciso um git push depois."],
      ["Ele continua no seu projeto: o Git traz o commit dela e junta as duas linhas num commit de merge.", "Correto: git pull é buscar + juntar. O resultado são os dois trabalhos no seu histórico, o seu ainda por enviar."],
    ],
    3,
    [
      "O pull traz commits do remoto; ele não descarta os seus.",
      "Quando os dois lados andaram, o Git junta as duas linhas, como num merge.",
      "A alternativa certa fala em juntar os dois trabalhos num commit de merge.",
    ],
  ),
  choice(
    "git-worktree-p1",
    "git-worktree",
    "A branch hotfix está aberta em ../projeto-hotfix e a correção dela já foi integrada em main. Você remove a pasta:\n`$ git worktree remove ../projeto-hotfix`\nO que acontece com a branch hotfix e seus commits?",
    [
      ["Continuam existindo: só a pasta (árvore de trabalho) é removida.", "Correto: a branch e o histórico ficam no repositório. Apagar a branch é outro comando, git branch -d."],
      ["A branch hotfix é apagada junto, mas os commits ficam em main.", "O git worktree remove não mexe em branches. Apagar a branch exige git branch -d."],
      ["Os commits da hotfix são apagados do histórico.", "O histórico é compartilhado por todas as pastas e permanece; remover a pasta não apaga commits."],
      ["O Git recusa remover, porque a branch hotfix ainda existe.", "Dá para remover: o comando só falha se a pasta tiver mudanças não commitadas ou se for a principal ou a atual."],
    ],
    0,
    [
      "Uma árvore de trabalho é só uma pasta com os arquivos de uma branch.",
      "Branches e commits pertencem ao repositório, que é compartilhado por todas as pastas.",
      "Remover a pasta não apaga a branch nem os commits.",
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

  {
    id: "git-init-3",
    conceptId: "git-init-clone",
    kind: "terminal",
    prompt:
      "O projeto já existe no remoto https://github.com/ramo/projeto.git e esta pasta está vazia. Copie o projeto para cá e confira o histórico com git log.",
    initialState: {
      ...emptyRepo(),
      hosted: { [REMOTE_URL]: hostRepo(REMOTE_URL, build({ "README.md": "# Projeto", "app.js": "console.log('oi');" }, "git init", "git add .", 'git commit -m "Primeira versão"')) },
    },
    checks: [
      { description: "O projeto foi copiado (a pasta é um repositório com o histórico do remoto)", test: ({ state }) => state.initialized && state.commits.length > 0 },
      { description: "Os arquivos do projeto vieram junto", test: ({ state }) => "app.js" in state.workingDir },
      { description: "O origin aponta para o repositório clonado", test: ({ state }) => state.origin === REMOTE_URL },
      { description: "Você conferiu o histórico com git log", test: (ctx) => ran(ctx, "git log") },
    ],
    solution: [`git clone ${REMOTE_URL}`, "git log"],
    hints: [
      "Para copiar um projeto que já existe, você não cria um repositório do zero com git init.",
      "O comando é git clone seguido do endereço (URL) do repositório.",
      `Digite git clone ${REMOTE_URL} e depois git log.`,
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

  // git merge
  {
    id: "git-merge-1",
    conceptId: "git-merge",
    kind: "terminal",
    prompt:
      "A branch feature/login tem um commit novo e main ainda está no commit anterior. Estando em main, traga o login para main e confira o resultado com git log --oneline.",
    initialState: featureAhead("feature/login", "login.md", "Adiciona tela de login"),
    checks: [
      { description: "main recebeu o login.md", test: ({ state }) => "login.md" in tipFiles(state, "main") },
      { description: "main e feature/login apontam para o mesmo commit", test: ({ state }) => state.branches.main === state.branches["feature/login"] },
      { description: "Foi fast-forward: nenhum commit de merge foi criado", test: ({ state }) => !hasMerge(state) },
      { description: "Você conferiu o histórico com git log --oneline", test: (ctx) => ran(ctx, "git log --oneline") },
    ],
    solution: ["git merge feature/login", "git log --oneline"],
    hints: [
      "O merge é feito na branch que vai receber os commits. Confira onde o HEAD está.",
      "git merge seguido do nome da branch que traz as mudanças.",
      "Digite git merge feature/login e depois git log --oneline.",
    ],
  },
  {
    id: "git-merge-2",
    conceptId: "git-merge",
    kind: "terminal",
    prompt:
      "As duas branches andaram: main ganhou notas.md e feature/login ganhou login.md. Em main, junte feature/login e use git log --oneline --all para ver o commit de merge.",
    initialState: replayFrom(
      featureAhead("feature/login", "login.md", "Adiciona tela de login"),
      "touch notas.md",
      "git add notas.md",
      'git commit -m "Adiciona notas"',
    ),
    checks: [
      { description: "main tem os arquivos das duas branches", test: ({ state }) => "login.md" in tipFiles(state, "main") && "notas.md" in tipFiles(state, "main") },
      { description: "Existe um commit de merge com dois pais", test: ({ state }) => hasMerge(state) },
      { description: "O HEAD continua em main", test: ({ state }) => state.head === "main" },
      { description: "Você conferiu o histórico com git log --oneline", test: (ctx) => ran(ctx, "git log --oneline") },
    ],
    solution: ["git merge feature/login", "git log --oneline --all"],
    hints: [
      "Como as duas branches andaram, o Git precisa criar um commit novo para juntar as duas linhas.",
      "Continue em main e use git merge com o nome da outra branch.",
      "Digite git merge feature/login e depois git log --oneline --all.",
    ],
  },
  {
    id: "git-merge-3",
    conceptId: "git-merge",
    kind: "terminal",
    prompt:
      "Você quer que o histórico registre a integração mesmo quando daria fast-forward. Em main, junte feature/busca com --no-ff e depois apague a branch feature/busca, que já foi integrada.",
    initialState: featureAhead("feature/busca", "busca.md", "Adiciona a busca"),
    checks: [
      { description: "Existe um commit de merge, mesmo sem divergência", test: ({ state }) => hasMerge(state) },
      { description: "main recebeu o busca.md", test: ({ state }) => "busca.md" in tipFiles(state, "main") },
      { description: "A branch feature/busca foi apagada", test: ({ state }) => !("feature/busca" in state.branches) },
      { description: "O HEAD continua em main", test: ({ state }) => state.head === "main" },
    ],
    solution: ["git merge --no-ff feature/busca", "git branch -d feature/busca"],
    hints: [
      "Existe uma opção do git merge que obriga a criar o commit de merge.",
      "Use git merge --no-ff com o nome da branch; depois apague a branch com git branch -d.",
      "Digite git merge --no-ff feature/busca e depois git branch -d feature/busca.",
    ],
  },

  // GitFlow
  {
    id: "gitflow-1",
    conceptId: "gitflow",
    kind: "terminal",
    prompt:
      "No GitFlow, o trabalho de cada dia acontece em develop, e cada funcionalidade tem a sua branch. Crie a branch develop a partir de main e, a partir de develop, a branch feature/busca. Termine com o HEAD em feature/busca e confira com git branch.",
    initialState: branchBase,
    checks: [
      { description: "A branch develop foi criada", test: ({ state }) => "develop" in state.branches },
      { description: "A branch feature/busca foi criada", test: ({ state }) => "feature/busca" in state.branches },
      { description: "O HEAD está em feature/busca", test: ({ state }) => state.head === "feature/busca" },
      { description: "Você listou as branches com git branch", test: (ctx) => ran(ctx, "git branch") },
    ],
    solution: ["git switch -c develop", "git switch -c feature/busca", "git branch"],
    hints: [
      "Cada nova branch nasce da branch em que o HEAD está. Primeiro develop, depois a feature.",
      "git switch -c cria a branch e já muda para ela.",
      "Digite git switch -c develop, git switch -c feature/busca e git branch.",
    ],
  },
  {
    id: "gitflow-2",
    conceptId: "gitflow",
    kind: "terminal",
    prompt:
      "A feature/busca está pronta e já tem um commit. Integre-a em develop com --no-ff, para o histórico mostrar a feature como um bloco, e apague a branch feature/busca. main não deve mudar.",
    initialState: build(
      { "README.md": "# Projeto" },
      "git init",
      "git add .",
      'git commit -m "Primeira versão"',
      "git switch -c develop",
      "git switch -c feature/busca",
      "touch busca.md",
      "git add busca.md",
      'git commit -m "Adiciona a busca"',
    ),
    checks: [
      { description: "develop recebeu a feature num commit de merge", test: ({ state }) => state.commits.some((c) => c.mergeParentId !== undefined && c.branch === "develop") },
      { description: "develop tem o busca.md", test: ({ state }) => "busca.md" in tipFiles(state, "develop") },
      { description: "A branch feature/busca foi apagada", test: ({ state }) => !("feature/busca" in state.branches) },
      { description: "main continua no commit original", test: ({ state }) => !("busca.md" in tipFiles(state, "main")) },
    ],
    solution: ["git switch develop", "git merge --no-ff feature/busca", "git branch -d feature/busca"],
    hints: [
      "A feature volta para develop, não para main. Mude para a branch que vai receber o trabalho.",
      "Em develop, use git merge --no-ff com o nome da feature; depois git branch -d.",
      "Digite git switch develop, git merge --no-ff feature/busca e git branch -d feature/busca.",
    ],
  },
  {
    id: "gitflow-3",
    conceptId: "gitflow",
    kind: "terminal",
    prompt:
      "Um erro urgente apareceu na versão em produção (main). Crie hotfix/erro-login a partir de main, crie corrige.md, prepare e faça commit. Depois integre o hotfix em main e também em develop, sempre com --no-ff, e apague a branch hotfix/erro-login.",
    initialState: build(
      { "README.md": "# Projeto" },
      "git init",
      "git add .",
      'git commit -m "Primeira versão"',
      "git switch -c develop",
      "touch nova.md",
      "git add nova.md",
      'git commit -m "Nova funcionalidade em andamento"',
      "git switch main",
    ),
    checks: [
      { description: "main recebeu a correção (corrige.md)", test: ({ state }) => "corrige.md" in tipFiles(state, "main") },
      { description: "develop recebeu a correção sem perder a funcionalidade nova", test: ({ state }) => "corrige.md" in tipFiles(state, "develop") && "nova.md" in tipFiles(state, "develop") },
      { description: "main não recebeu a funcionalidade que ainda está em develop", test: ({ state }) => !("nova.md" in tipFiles(state, "main")) },
      { description: "A branch hotfix/erro-login foi apagada", test: ({ state }) => !("hotfix/erro-login" in state.branches) },
    ],
    solution: [
      "git switch -c hotfix/erro-login",
      "touch corrige.md",
      "git add corrige.md",
      'git commit -m "Corrige erro de login"',
      "git switch main",
      "git merge --no-ff hotfix/erro-login",
      "git switch develop",
      "git merge --no-ff hotfix/erro-login",
      "git branch -d hotfix/erro-login",
    ],
    hints: [
      "O hotfix nasce de main (produção) e volta para duas branches: main e develop.",
      "Faça o commit na hotfix, depois git switch + git merge --no-ff em main e de novo em develop. Só então apague a hotfix.",
      'Digite git switch -c hotfix/erro-login, touch corrige.md, git add corrige.md, git commit -m "Corrige erro de login", git switch main, git merge --no-ff hotfix/erro-login, git switch develop, git merge --no-ff hotfix/erro-login e git branch -d hotfix/erro-login.',
    ],
  },

  // Sincronização com remoto (push e pull)
  {
    id: "sincronizacao-remoto-1",
    conceptId: "sincronizacao-remoto",
    kind: "terminal",
    prompt:
      "O projeto tem um commit local. Conecte-o ao remoto https://github.com/ramo/projeto.git com o nome origin e envie a branch main, guardando o vínculo com -u. Confira o endereço com git remote -v.",
    initialState: { ...branchBase, hosted: {} },
    checks: [
      { description: "O remoto origin foi configurado", test: ({ state }) => state.origin === REMOTE_URL },
      { description: "A branch main chegou ao remoto", test: ({ state }) => state.hosted[REMOTE_URL]?.branches.main === state.branches.main },
      { description: "A main local ficou vinculada à origin/main", test: ({ state }) => state.upstream.includes("main") },
      { description: "Você conferiu o remoto com git remote -v", test: (ctx) => ran(ctx, "git remote -v") },
    ],
    solution: [`git remote add origin ${REMOTE_URL}`, "git push -u origin main", "git remote -v"],
    hints: [
      "São dois passos: primeiro conectar o remoto, depois enviar os commits.",
      "git remote add origin <url> conecta; git push -u origin main envia e vincula a branch.",
      `Digite git remote add origin ${REMOTE_URL}, git push -u origin main e git remote -v.`,
    ],
  },
  {
    id: "sincronizacao-remoto-2",
    conceptId: "sincronizacao-remoto",
    kind: "terminal",
    prompt:
      "Sua colega enviou um commit para o remoto e você ainda não o tem. Traga-o para o seu projeto e confira com git log --oneline.",
    initialState: linkedBehind,
    checks: [
      { description: "O commit da colega chegou (contato.md)", test: ({ state }) => "contato.md" in tipFiles(state, "main") },
      { description: "Sua main está igual à main do remoto", test: ({ state }) => state.branches.main === state.hosted[REMOTE_URL]?.branches.main },
      { description: "Você conferiu o histórico com git log --oneline", test: (ctx) => ran(ctx, "git log --oneline") },
    ],
    solution: ["git pull", "git log --oneline"],
    hints: [
      "Receber commits do remoto é o caminho contrário de git push.",
      "git pull traz os commits novos da branch vinculada.",
      "Digite git pull e depois git log --oneline.",
    ],
  },
  {
    id: "sincronizacao-remoto-3",
    conceptId: "sincronizacao-remoto",
    kind: "terminal",
    prompt:
      "Você fez um commit local (meu.md), mas sua colega enviou outro antes. Tente enviar com git push e leia o erro. Depois traga o trabalho dela com git pull e envie de novo.",
    initialState: replayFrom(linkedBehind, "touch meu.md", "git add meu.md", 'git commit -m "Adiciona meu.md"'),
    checks: [
      { description: "Seu commit chegou ao remoto", test: ({ state }) => state.hosted[REMOTE_URL]?.branches.main === state.branches.main },
      { description: "O trabalho da colega está no seu projeto (contato.md)", test: ({ state }) => "contato.md" in tipFiles(state, "main") },
      { description: "O seu trabalho continua no projeto (meu.md)", test: ({ state }) => "meu.md" in tipFiles(state, "main") },
    ],
    solution: ["git pull", "git push"],
    hints: [
      "O remoto recusa o envio quando tem commits que você ainda não tem.",
      "Primeiro traga os commits dela com git pull; o Git junta as duas linhas num merge. Depois envie.",
      "Digite git pull e depois git push.",
    ],
  },

  // git worktree
  {
    id: "git-worktree-1",
    conceptId: "git-worktree",
    kind: "terminal",
    prompt:
      "Você precisa corrigir um bug sem mexer na pasta onde está trabalhando. Crie uma árvore de trabalho em ../projeto-hotfix com a nova branch hotfix e confira com git worktree list.",
    initialState: branchBase,
    checks: [
      { description: "A pasta projeto-hotfix foi criada como árvore de trabalho", test: ({ state }) => state.worktrees.some((t) => t.path === "projeto-hotfix") },
      { description: "A branch hotfix existe", test: ({ state }) => "hotfix" in state.branches },
      { description: "A pasta atual continua em main", test: ({ state }) => state.head === "main" && state.cwd === "projeto" },
      { description: "Você listou as árvores com git worktree list", test: (ctx) => ran(ctx, "git worktree list") },
    ],
    solution: ["git worktree add ../projeto-hotfix -b hotfix", "git worktree list"],
    hints: [
      "git worktree add abre outra pasta ligada ao mesmo repositório.",
      "Use -b para criar a branch junto: git worktree add <pasta> -b <branch>.",
      "Digite git worktree add ../projeto-hotfix -b hotfix e depois git worktree list.",
    ],
  },
  {
    id: "git-worktree-2",
    conceptId: "git-worktree",
    kind: "terminal",
    prompt:
      "A árvore ../projeto-hotfix já existe. Entre nela com cd, crie corrige.md, prepare e faça commit. Depois volte para ../projeto e use git log --oneline --all para ver que o commit está só na hotfix.",
    initialState: worktreeBase,
    checks: [
      { description: "A hotfix tem um commit novo", test: ({ state }) => state.branches.hotfix !== state.branches.main && "corrige.md" in tipFiles(state, "hotfix") },
      { description: "main continua no commit anterior", test: ({ state }) => state.branches.main === worktreeBase.branches.main },
      { description: "Você voltou para a pasta projeto", test: ({ state }) => state.cwd === "projeto" },
      { description: "Você conferiu o histórico com git log --oneline --all", test: (ctx) => ran(ctx, "git log --oneline --all") },
    ],
    solution: ["cd ../projeto-hotfix", "touch corrige.md", "git add corrige.md", 'git commit -m "Corrige o bug"', "cd ../projeto", "git log --oneline --all"],
    hints: [
      "Cada árvore de trabalho é uma pasta: use cd para entrar nela e depois para voltar.",
      "Dentro da projeto-hotfix o fluxo é o de sempre: touch, git add e git commit.",
      'Digite cd ../projeto-hotfix, touch corrige.md, git add corrige.md, git commit -m "Corrige o bug", cd ../projeto e git log --oneline --all.',
    ],
  },
  {
    id: "git-worktree-3",
    conceptId: "git-worktree",
    kind: "terminal",
    prompt:
      "A correção já está commitada na hotfix. Em main, integre a hotfix com git merge, remova a árvore ../projeto-hotfix com git worktree remove e apague a branch hotfix.",
    initialState: worktreeFixed,
    checks: [
      { description: "main recebeu a correção (corrige.md)", test: ({ state }) => "corrige.md" in tipFiles(state, "main") },
      { description: "A árvore projeto-hotfix foi removida", test: ({ state }) => state.worktrees.length === 0 },
      { description: "A branch hotfix foi apagada", test: ({ state }) => !("hotfix" in state.branches) },
    ],
    solution: ["git merge hotfix", "git worktree remove ../projeto-hotfix", "git branch -d hotfix"],
    hints: [
      "A ordem importa: integre primeiro; só dá para apagar a branch quando ela não está aberta numa pasta.",
      "git merge hotfix, depois git worktree remove <pasta> e por último git branch -d hotfix.",
      "Digite git merge hotfix, git worktree remove ../projeto-hotfix e git branch -d hotfix.",
    ],
  },

  // "Corrija o erro": o estado inicial já tem um deslize comum; o estudante o resolve
  {
    id: "git-init-clone-fix",
    conceptId: "git-init-clone",
    kind: "terminal",
    prompt:
      "Você tentou copiar o projeto com `git clone https://github.com/ramo/projet.git` e o Git respondeu: fatal: repository not found. O endereço certo é https://github.com/ramo/projeto.git. Corrija o comando e confirme o endereço do remoto com git remote -v.",
    initialState: cloneStart,
    checks: [
      { description: "O projeto foi copiado (a pasta é um repositório com o histórico do remoto)", test: ({ state }) => state.initialized && state.commits.length > 0 },
      { description: "O origin aponta para https://github.com/ramo/projeto.git", test: ({ state }) => state.origin === REMOTE_URL },
      { description: "Você conferiu o endereço com git remote -v", test: (ctx) => ran(ctx, "git remote -v") },
    ],
    solution: [`git clone ${REMOTE_URL}`, "git remote -v"],
    hints: [
      "O Git não encontrou repositório nesse endereço. Confira a URL letra por letra.",
      "O nome do repositório termina em projeto.git, com o o final.",
      `Digite git clone ${REMOTE_URL} e depois git remote -v.`,
    ],
  },
  {
    id: "git-status-fix",
    conceptId: "git-status",
    kind: "terminal",
    prompt:
      "Você commitou o index.html e publicou o site, mas o estilo.css não foi junto. Use git status para descobrir por que ele ficou de fora e faça um novo commit que o inclua.",
    initialState: build({ "index.html": "<h1>Loja</h1>" }, "git init", "git add .", 'git commit -m "Adiciona a home"', "touch estilo.css"),
    checks: [
      { description: "Você conferiu o estado com git status", test: (ctx) => ran(ctx, "git status") },
      { description: "O estilo.css entrou no histórico", test: ({ state }) => "estilo.css" in headSnapshot(state) },
      { description: "Existem dois commits", test: ({ state }) => state.commits.length >= 2 },
    ],
    solution: ["git status", "git add estilo.css", 'git commit -m "Adiciona o estilo"'],
    hints: [
      "Comece com git status: ele mostra o que o Git ainda não acompanha.",
      "O estilo.css aparece em Untracked files: foi criado, mas nunca adicionado.",
      'Digite git status, git add estilo.css e git commit -m "Adiciona o estilo".',
    ],
  },
  {
    id: "git-add-fix",
    conceptId: "git-add",
    kind: "terminal",
    prompt:
      "Você preparou o README.md, mas o editou de novo antes do commit. O commit saiu com a versão antiga e o git status mostra o README.md modificado. Faça a versão mais recente entrar no histórico.",
    initialState: build(
      { "README.md": "# Receitas" },
      "git init",
      "git add .",
      'git commit -m "Primeira versão"',
      "edit README.md",
      "git add README.md",
      "edit README.md",
      'git commit -m "Atualiza o README"',
    ),
    checks: [
      { description: "A versão mais recente do README.md está no último commit", test: ({ state }) => headSnapshot(state)["README.md"] === state.workingDir["README.md"] },
      { description: "Existem três commits", test: ({ state }) => state.commits.length >= 3 },
    ],
    solution: ["git add README.md", 'git commit -m "Inclui a última edição"'],
    hints: [
      "O commit grava a versão que estava na staging area no momento do git add.",
      "A edição nova ficou de fora: ela precisa de um novo git add e de um novo commit.",
      'Digite git add README.md e git commit -m "Inclui a última edição".',
    ],
  },
  {
    id: "git-commit-fix",
    conceptId: "git-commit",
    kind: "terminal",
    prompt:
      "Você criou o aviso.md e rodou `git commit -m 'Adiciona aviso'`, mas nenhum commit foi criado: o Git disse que não havia nada preparado. Faça o commit que inclua o aviso.md.",
    initialState: build({ "README.md": "# Site" }, "git init", "git add .", 'git commit -m "Primeira versão"', "touch aviso.md"),
    checks: [
      { description: "Existem dois commits", test: ({ state }) => state.commits.length >= 2 },
      { description: "O aviso.md está no último commit", test: ({ state }) => "aviso.md" in headSnapshot(state) },
    ],
    solution: ["git add aviso.md", 'git commit -m "Adiciona aviso"'],
    hints: [
      "O git commit só grava o que está na staging area.",
      "O aviso.md é novo: o Git ainda não o conhece. Falta um passo antes do commit.",
      'Digite git add aviso.md e git commit -m "Adiciona aviso".',
    ],
  },
  {
    id: "branch-fix",
    conceptId: "branch",
    kind: "terminal",
    prompt:
      "Você alterou o README.md em main e tentou mudar para feature/login, mas o Git recusou: error: local changes would be overwritten by checkout. O README.md também é diferente na feature/login, e o Git não troca de branch com a sua mudança solta. Guarde o trabalho com um commit em main e depois vá para feature/login.",
    initialState: build(
      { "README.md": "# Projeto" },
      "git init",
      "git add .",
      'git commit -m "Primeira versão"',
      "git switch -c feature/login",
      "edit README.md",
      "git add README.md",
      'git commit -m "Muda o README na feature"',
      "git switch main",
      "edit README.md",
      "edit README.md",
    ),
    checks: [
      { description: "O seu trabalho ficou guardado num commit em main", test: ({ state }) => (tipFiles(state, "main")["README.md"] ?? "").includes("edição 2") },
      { description: "O HEAD está em feature/login", test: ({ state }) => state.head === "feature/login" },
    ],
    solution: ["git add README.md", 'git commit -m "Salva o trabalho em main"', "git switch feature/login"],
    hints: [
      "O Git não troca de branch se isso apagasse mudanças que ainda não foram guardadas.",
      "Guarde a mudança num commit em main (git add e git commit) e só então troque de branch.",
      'Digite git add README.md, git commit -m "Salva o trabalho em main" e git switch feature/login.',
    ],
  },
  {
    id: "git-merge-fix",
    conceptId: "git-merge",
    kind: "terminal",
    prompt:
      "Você estava em feature/login (que tem o login.md) e rodou `git merge main`, esperando levar o login para main. O Git só respondeu Already up to date, e a main continua sem o login.md. Faça o login chegar à main.",
    initialState: replayFrom(featureAhead("feature/login", "login.md", "Adiciona tela de login"), "git switch feature/login"),
    checks: [
      { description: "A main recebeu o login.md", test: ({ state }) => "login.md" in tipFiles(state, "main") },
      { description: "O HEAD está em main", test: ({ state }) => state.head === "main" },
    ],
    solution: ["git switch main", "git merge feature/login"],
    hints: [
      "O merge traz commits para a branch em que você está. Em qual branch você deve estar?",
      "Troque para main e faça o merge da branch que tem o login.",
      "Digite git switch main e git merge feature/login.",
    ],
  },
  {
    id: "gitflow-fix",
    conceptId: "gitflow",
    kind: "terminal",
    prompt:
      "A correção hotfix/erro-login foi integrada em main com --no-ff, mas ninguém a levou para develop, e no GitFlow o hotfix volta para as duas branches. Integre a hotfix em develop com --no-ff, sem perder o nova.md, e apague a branch hotfix/erro-login.",
    initialState: hotfixOnlyInMain,
    checks: [
      { description: "A develop recebeu a correção num commit de merge", test: ({ state }) => state.commits.some((c) => c.mergeParentId !== undefined && c.branch === "develop") },
      { description: "A develop tem a correção e a funcionalidade nova", test: ({ state }) => "corrige.md" in tipFiles(state, "develop") && "nova.md" in tipFiles(state, "develop") },
      { description: "A branch hotfix/erro-login foi apagada", test: ({ state }) => !("hotfix/erro-login" in state.branches) },
    ],
    solution: ["git switch develop", "git merge --no-ff hotfix/erro-login", "git branch -d hotfix/erro-login"],
    hints: [
      "Correções urgentes (hotfix) voltam para main e também para develop.",
      "Mude para develop, integre a hotfix com --no-ff e só depois apague a branch.",
      "Digite git switch develop, git merge --no-ff hotfix/erro-login e git branch -d hotfix/erro-login.",
    ],
  },
  {
    id: "sincronizacao-remoto-fix",
    conceptId: "sincronizacao-remoto",
    kind: "terminal",
    prompt:
      "Você conectou o remoto com git remote add origin e tentou enviar com git push, mas o Git respondeu: fatal: The current branch main has no upstream branch. Envie a main de modo que ela fique vinculada à origin/main e confirme com git status.",
    initialState: replayFrom({ ...branchBase, hosted: {} }, `git remote add origin ${REMOTE_URL}`),
    checks: [
      { description: "A main chegou ao remoto", test: ({ state }) => state.hosted[REMOTE_URL]?.branches.main === state.branches.main },
      { description: "A main local ficou vinculada à origin/main", test: ({ state }) => state.upstream.includes("main") },
      { description: "Você conferiu com git status", test: (ctx) => ran(ctx, "git status") },
    ],
    solution: ["git push -u origin main", "git status"],
    hints: [
      "É a primeira vez que a main é enviada: o Git ainda não sabe a qual branch do remoto ela corresponde.",
      "Use git push com -u, o nome do remoto e o nome da branch.",
      "Digite git push -u origin main e depois git status.",
    ],
  },
  {
    id: "git-worktree-fix",
    conceptId: "git-worktree",
    kind: "terminal",
    prompt:
      "A branch hotfix está aberta em ../projeto-hotfix. Você, na pasta projeto, tentou git switch hotfix e o Git recusou: fatal: 'hotfix' is already checked out at '~/projeto-hotfix'. Uma branch só pode estar aberta em uma pasta por vez. Para trabalhar nela, entre na pasta dela, crie extra.md, prepare e faça commit.",
    initialState: worktreeBase,
    checks: [
      { description: "A hotfix tem um commit novo com o extra.md", test: ({ state }) => "extra.md" in tipFiles(state, "hotfix") && state.branches.hotfix !== worktreeBase.branches.hotfix },
      { description: "A main continua no commit anterior", test: ({ state }) => state.branches.main === worktreeBase.branches.main },
      { description: "Você trabalhou na pasta projeto-hotfix", test: ({ state }) => state.cwd === "projeto-hotfix" },
    ],
    solution: ["cd ../projeto-hotfix", "touch extra.md", "git add extra.md", 'git commit -m "Adiciona extra"'],
    hints: [
      "Cada branch aberta mora numa pasta: use cd para ir até ela.",
      "Dentro de projeto-hotfix o fluxo é o de sempre: touch, git add e git commit.",
      'Digite cd ../projeto-hotfix, touch extra.md, git add extra.md e git commit -m "Adiciona extra".',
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

/**
 * Atividades do conceito na ordem em que o tutor as escolhe: a primeira tarefa, a previsão
 * ("-p1"), o "corrija o erro" ("-fix") e então as demais. Assim, quem acerta duas seguidas
 * pratica e também prevê, em vez de repetir só tarefas parecidas.
 */
export function activitiesFor(conceptId: ConceptId): Activity[] {
  const all = ACTIVITIES.filter((a) => a.conceptId === conceptId);
  const predict = all.filter((a) => a.id.endsWith("-p1"));
  const fix = all.filter((a) => a.id.endsWith("-fix"));
  const regular = all.filter((a) => !predict.includes(a) && !fix.includes(a));
  return [...regular.slice(0, 1), ...predict, ...fix, ...regular.slice(1)];
}
