// Apresentação de cada conceito do MVP (spec 05, tela "Apresentação do conceito").
import type { ConceptId } from "@/domain/concepts";
import { replay, replayFrom } from "@/simulator/commands";
import type { RepoState } from "@/simulator/repo";

export interface Presentation {
  /** Título da tela: a ideia central em uma frase. */
  headline: string;
  /** Sintaxe do comando; partes entre < > são as que o estudante troca. */
  syntax?: string;
  /** No máximo duas frases, sobre o efeito no repositório. */
  summary: string;
  changes: string;
  unchanged: string;
  /**
   * Demonstração: o estado antes e o comando. Se o comando muda o estado, a tela mostra
   * antes e depois nas áreas do Git; senão (ex.: git status), mostra a saída do terminal.
   */
  demo?: { before: RepoState; command: string };
  /** Exemplo do dia a dia, para conceitos sem transformação visível. */
  example?: { kind: "text" | "code"; content: string };
  /** Pergunta de reflexão usada no resumo da sessão. */
  reflect: string;
}

const firstCommit = (files: Record<string, string>) => replay(files, "git init", "git add .", 'git commit -m "primeiro commit"');

export const PRESENTATIONS: Partial<Record<ConceptId, Presentation>> = {
  versionamento: {
    headline: "Cada versão do projeto fica guardada",
    summary:
      "Versionamento registra como os arquivos estavam a cada mudança, quem mudou e por quê. Assim dá para comparar versões e voltar atrás.",
    changes: "Cada mudança importante vira uma versão registrada",
    unchanged: "Você continua editando os arquivos normalmente",
    example: {
      kind: "text",
      content:
        "Sem versionamento: projeto_final.zip, projeto_final_v2.zip, projeto_final_agora_vai.zip. Com versionamento: uma pasta só, com o histórico de todas as versões.",
    },
    reflect: "Em uma frase: que problema do seu dia a dia o versionamento resolveria?",
  },
  git: {
    headline: "O Git guarda o histórico no seu computador",
    summary:
      "Git é a ferramenta de versionamento mais usada. Ele roda na sua máquina, funciona sem internet e não é a mesma coisa que o GitHub.",
    changes: "O projeto passa a ter um histórico completo, na sua máquina",
    unchanged: "Seu editor e seus arquivos: o Git trabalha ao lado deles",
    example: {
      kind: "text",
      content:
        "O Git é como os pontos de salvamento de um jogo, guardados no seu computador. O GitHub é um site onde você pode deixar uma cópia desses salvamentos para compartilhar.",
    },
    reflect: "Em uma frase: qual é a diferença entre Git e GitHub?",
  },
  "repositorio-git": {
    headline: "Um repositório é o projeto mais a pasta .git",
    summary:
      "O Git guarda commits e configurações numa pasta oculta, a .git, dentro do projeto. Apagar essa pasta apaga o histórico, não os arquivos.",
    changes: "Aparece a pasta oculta .git",
    unchanged: "Os arquivos do projeto ficam onde estavam",
    example: {
      kind: "code",
      content: "projeto/\n├── .git/        o histórico mora aqui\n├── index.html\n└── style.css",
    },
    reflect: "Em uma frase: o que se perde se alguém apagar a pasta .git?",
  },
  "repositorio-local": {
    headline: "O repositório local é a sua cópia",
    summary:
      "É o repositório que está no seu computador. Você edita, prepara e cria commits sem internet e sem afetar ninguém.",
    changes: "Seus commits ficam gravados na sua máquina",
    unchanged: "Ninguém mais vê esses commits até você enviá-los a um remoto",
    example: {
      kind: "text",
      content:
        "Você pode criar dez commits no ônibus, sem internet. Seus colegas só vão vê-los quando você os enviar para um repositório remoto, que é um conceito para depois.",
    },
    reflect: "Em uma frase: por que criar um commit não exige internet?",
  },
  "diretorio-trabalho": {
    headline: "O diretório de trabalho é onde você edita",
    summary: "É a pasta com os arquivos que você vê e muda. O Git percebe as mudanças, mas não grava nada sozinho.",
    changes: "O arquivo editado aparece como modificado (M)",
    unchanged: "O histórico: nenhum commit foi criado",
    demo: { before: firstCommit({ "README.md": "# Loja" }), command: "edit README.md" },
    reflect: "Em uma frase: onde fica uma mudança que você acabou de salvar no editor?",
  },
  "staging-area": {
    headline: "A staging area monta o próximo commit",
    summary: "Você escolhe quais mudanças entram no próximo commit. O que não for preparado fica de fora.",
    changes: "O arquivo preparado aparece na staging area (A)",
    unchanged: "O histórico: preparar ainda não é gravar",
    demo: {
      before: replay({ "index.html": "<h1>Loja</h1>", "style.css": "h1 { color: teal; }" }, "git init"),
      command: "git add index.html",
    },
    reflect: "Em uma frase: por que pode ser útil preparar só parte das mudanças?",
  },
  commit: {
    headline: "Um commit é uma fotografia do projeto",
    summary: "Ele grava no histórico o que estava na staging area, com mensagem, autor e data.",
    changes: "Surge um commit novo no histórico",
    unchanged: "Seus arquivos: eles continuam no diretório de trabalho",
    demo: { before: replay({ "README.md": "# Loja" }, "git init", "git add README.md"), command: 'git commit -m "Primeira versão"' },
    reflect: "Em uma frase: o que entra num commit e o que fica de fora?",
  },
  historico: {
    headline: "O histórico conta a história do projeto",
    summary: "Cada commit aponta para o anterior. O HEAD indica onde você está, normalmente no commit mais recente.",
    changes: "O commit novo entra no topo e o HEAD passa para ele",
    unchanged: "Os commits antigos: nenhum é apagado",
    demo: {
      before: replay({ "README.md": "# Loja" }, "git init", "git add .", 'git commit -m "primeiro commit"', "edit README.md", "git add README.md"),
      command: 'git commit -m "Melhora o README"',
    },
    reflect: "Em uma frase: como o histórico ajuda a descobrir quando um problema começou?",
  },
  "git-init-clone": {
    headline: "git init cria o repositório; git clone copia um que já existe",
    syntax: "git init · git clone <url>",
    summary:
      "git init transforma a pasta atual num repositório Git, criando a pasta .git. git clone copia um repositório do remoto, com todo o histórico, e já o deixa ligado ao origin.",
    changes: "A pasta vira um repositório: surge a .git",
    unchanged: "Os arquivos: nenhum entra no histórico sozinho",
    demo: { before: replay({ "index.html": "<h1>Loja</h1>", "style.css": "h1 { color: teal; }" }), command: "git init" },
    reflect: "Em uma frase: quando você usaria git clone em vez de git init?",
  },
  "git-status": {
    headline: "git status mostra onde cada arquivo está",
    syntax: "git status",
    summary:
      "Lista o que está preparado, o que foi modificado e o que não é rastreado. Use antes de qualquer outro comando.",
    changes: "Nada: ele só mostra o estado",
    unchanged: "Arquivos, staging area e histórico",
    demo: {
      before: replay(
        { "README.md": "# Loja", "app.js": "console.log('loja');" },
        "git init",
        "git add .",
        'git commit -m "primeiro commit"',
        "edit app.js",
        "touch notas.txt",
      ),
      command: "git status",
    },
    reflect: "Em uma frase: o que a seção \"Changes not staged for commit\" quer dizer?",
  },
  "git-add": {
    headline: "git add prepara mudanças",
    syntax: "git add <arquivo>",
    summary: "Copia a versão atual do arquivo para a staging area. Use git add . para preparar tudo de uma vez.",
    changes: "Os arquivos aparecem na staging area (A)",
    unchanged: "O histórico e os próprios arquivos",
    demo: {
      before: replay({ "index.html": "<h1>Loja</h1>", "style.css": "h1 { color: teal; }" }, "git init"),
      command: "git add .",
    },
    reflect: "Em uma frase: o que acontece se você editar um arquivo depois do git add?",
  },
  "git-commit": {
    headline: "git commit grava o que está preparado",
    syntax: 'git commit -m "<mensagem>"',
    summary: "Cria um commit com tudo o que está na staging area. A mensagem explica a mudança.",
    changes: "Surge um commit com os arquivos preparados",
    unchanged: "Arquivos que não foram preparados ficam de fora",
    demo: {
      before: replay({ "app.js": "export const soma = (a, b) => a + b;", "teste.js": "// TODO" }, "git init", "git add app.js"),
      command: 'git commit -m "Adiciona app.js"',
    },
    reflect: "Em uma frase: por que teste.js não entrou no commit?",
  },
  branch: {
    headline: "Uma branch é um ponteiro para um commit",
    syntax: "git branch <nome> · git switch <nome> · git switch -c <nome>",
    summary: "Uma branch cria uma linha de trabalho sem copiar o projeto. Commits novos avançam apenas o ponteiro da branch ativa.",
    changes: "O grafo mostra novos nomes apontando para commits e o HEAD na branch atual",
    unchanged: "Os commits já existentes e as outras branches",
    demo: {
      before: replay({ "README.md": "# Projeto" }, "git init", "git add .", 'git commit -m "Primeira versão"'),
      command: "git branch feature/login",
    },
    reflect: "Em uma frase: quando você cria uma branch, o que muda no histórico?",
  },
  "repositorio-remoto": {
    headline: "O remoto é uma cópia do projeto em outro lugar",
    summary:
      "Um repositório remoto fica hospedado fora do seu computador, como no GitHub, e é acessado por uma URL. O nome padrão dele é origin.",
    changes: "Nada no seu repositório local: o remoto só aparece quando você envia ou traz commits",
    unchanged: "Seus arquivos, a staging area e o histórico local",
    example: {
      kind: "code",
      content:
        "https://github.com/ramo/projeto.git   ← endereço do remoto\norigin                                ← nome que o Git dá a ele\n\nSeu computador: repositório local\nGitHub: repositório remoto (origin)",
    },
    reflect: "Em uma frase: por que o remoto não substitui o repositório local?",
  },
  "git-merge": {
    headline: "git merge junta o trabalho de duas branches",
    syntax: "git merge <branch>",
    summary:
      "Traz os commits da outra branch para a branch atual. Se as duas andaram, nasce um commit de merge com dois pais.",
    changes: "A branch atual recebe os commits da outra e, se preciso, um commit de merge",
    unchanged: "A outra branch: ela continua onde estava",
    demo: {
      before: replay(
        { "README.md": "# Projeto" },
        "git init",
        "git add .",
        'git commit -m "Primeira versão"',
        "git switch -c feature/login",
        "touch login.md",
        "git add login.md",
        'git commit -m "Adiciona login"',
        "git switch main",
        "touch notas.md",
        "git add notas.md",
        'git commit -m "Adiciona notas"',
      ),
      command: "git merge feature/login",
    },
    reflect: "Em uma frase: o que muda na branch atual e o que continua igual na outra depois do merge?",
  },
  gitflow: {
    headline: "O GitFlow dá um papel a cada branch",
    syntax: "git switch -c feature/<nome> · git merge --no-ff feature/<nome>",
    summary:
      "main guarda o que foi entregue, develop reúne o trabalho em andamento e cada funcionalidade nasce numa feature/* a partir de develop. Ao terminar, a feature volta para develop com merge --no-ff, e release/* e hotfix/* fecham em main.",
    changes: "A feature volta para develop num commit de merge, que registra a funcionalidade",
    unchanged: "main: ela só recebe o que já foi testado",
    demo: {
      before: replay(
        { "README.md": "# Projeto" },
        "git init",
        "git add .",
        'git commit -m "Primeira versão"',
        "git switch -c develop",
        "git switch -c feature/login",
        "touch login.md",
        "git add login.md",
        'git commit -m "Adiciona login"',
        "git switch develop",
      ),
      command: "git merge --no-ff feature/login",
    },
    reflect: "Em uma frase: por que o GitFlow usa merge --no-ff ao encerrar uma feature?",
  },
  "sincronizacao-remoto": {
    headline: "push envia, pull traz",
    syntax: "git push -u origin <branch> · git pull",
    summary:
      "git push envia seus commits para o remoto e git pull traz os commits novos de lá. Se o remoto andou, faça o pull antes de enviar.",
    changes: "O remoto recebe seus commits (push) ou o seu repositório recebe os de lá (pull)",
    unchanged: "Seus arquivos e a staging area, que só mudam se o pull trouxer algo novo",
    demo: {
      before: replayFrom(
        replay({ "README.md": "# Projeto" }, "git init", "git add .", 'git commit -m "Primeira versão"'),
        "git remote add origin https://github.com/ramo/projeto.git",
      ),
      command: "git push -u origin main",
    },
    reflect: "Em uma frase: por que o push é recusado quando o remoto tem commits que você não tem?",
  },
  "git-worktree": {
    headline: "Uma pasta a mais para outra branch",
    syntax: "git worktree add -b <branch> <pasta>",
    summary:
      "Abre outra pasta de trabalho ligada ao mesmo repositório, com uma branch própria. O histórico é compartilhado, então não é preciso clonar de novo.",
    changes: "Surge uma nova pasta de trabalho com a branch nova aberta nela",
    unchanged: "A pasta e a branch em que você estava, com tudo o que estava fazendo",
    demo: {
      before: replay({ "README.md": "# Projeto" }, "git init", "git add .", 'git commit -m "Primeira versão"'),
      command: "git worktree add ../projeto-hotfix -b hotfix",
    },
    reflect: "Em uma frase: em que situação uma worktree ajuda mais do que trocar de branch?",
  },
};

export function getPresentation(conceptId: ConceptId): Presentation {
  const p = PRESENTATIONS[conceptId];
  if (!p) throw new Error(`Conceito sem apresentação: ${conceptId}`);
  return p;
}
