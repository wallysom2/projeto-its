// Explicações curtas de cada conceito do MVP (spec 04: até ~80 palavras).
import type { ConceptId } from "@/domain/concepts";

export const CONCEPT_INTROS: Partial<Record<ConceptId, string>> = {
  versionamento:
    "Versionamento de código é registrar a evolução de um projeto ao longo do tempo. Cada versão guarda como os arquivos estavam num momento, quem fez a mudança e por quê. Assim você pode comparar versões, voltar a uma versão anterior quando algo quebra e trabalhar com outras pessoas sem sobrescrever o trabalho delas.",
  git:
    "Git é uma ferramenta de versionamento distribuída: cada cópia de um repositório tem o histórico completo do projeto. Ele roda no seu computador, então funciona mesmo sem internet. Git não é a mesma coisa que GitHub: o GitHub é um serviço on-line que hospeda repositórios Git.",
  "repositorio-git":
    "Um repositório Git é um projeto cujo histórico é controlado pelo Git. Ele é formado pelos arquivos do projeto e por uma pasta oculta chamada .git, onde o Git guarda os commits e as configurações. Apagar a pasta .git apaga o histórico, mas não os arquivos atuais.",
  "repositorio-local":
    "O repositório local é a cópia do repositório que está no seu computador. É nele que você trabalha: edita arquivos, prepara mudanças e cria commits, sem internet e sem afetar ninguém. Para compartilhar o trabalho, o repositório local pode depois ser ligado a um repositório remoto.",
  "diretorio-trabalho":
    "O diretório de trabalho é a pasta com os arquivos do projeto que você vê e edita. Quando você muda um arquivo, a mudança fica só no diretório de trabalho: o Git percebe que algo mudou, mas ainda não guardou nada no histórico. Arquivos novos aparecem como \"não rastreados\" até serem adicionados.",
  "staging-area":
    "A staging area (área de preparação, ou índice) é onde você monta o próximo commit. Você escolhe com git add quais mudanças do diretório de trabalho entram nela. Assim dá para gravar só parte das mudanças: a correção de um bug num commit e um recurso novo em outro.",
  commit:
    "Um commit é uma fotografia do projeto gravada no histórico. Ele guarda o conteúdo que estava na staging area, uma mensagem que explica a mudança, o autor, a data e uma ligação com o commit anterior. Cada commit tem um identificador único (hash), como a1b2c3d.",
  historico:
    "O histórico de commits é a sequência de commits do projeto, cada um apontando para o anterior. Ele conta o que mudou, quando e por quê. HEAD indica o commit em que você está agora. Boas mensagens de commit tornam o histórico fácil de entender.",
  branch:
    "Uma branch é um ponteiro leve para um commit. Criar uma branch abre uma linha de trabalho separada sem copiar os arquivos nem alterar a branch atual. Use git branch para criar e git switch para mudar; ao criar commits, só o ponteiro da branch ativa avança.",
  "git-init-clone":
    "git init transforma a pasta atual num repositório Git, criando a pasta .git; os arquivos que já estavam ali continuam não rastreados até você usar git add e git commit. git clone <url> faz o caminho inverso: copia um repositório que já existe no remoto, com todo o histórico, e deixa o projeto pronto para trabalhar.",
  "git-status":
    "git status mostra o estado dos arquivos: o que está preparado para o próximo commit (Changes to be committed), o que foi modificado mas não preparado (Changes not staged for commit) e o que é novo e ainda não rastreado (Untracked files). Use-o para se orientar antes de qualquer outro comando.",
  "git-add":
    "git add copia mudanças do diretório de trabalho para a staging area. Use git add <arquivo> para preparar um arquivo específico ou git add . para preparar todos os arquivos novos e modificados. Se você editar o arquivo de novo depois do add, precisa adicioná-lo outra vez.",
  "git-commit":
    "git commit grava no histórico tudo o que está na staging area. Use git commit -m \"mensagem\" para descrever a mudança. Sem nada preparado, não há o que gravar. Depois do commit, git log mostra o novo commit no topo do histórico.",
  "repositorio-remoto":
    "Um repositório remoto é uma cópia do projeto hospedada em outro lugar, como o GitHub, acessada por uma URL. Ele serve para compartilhar o trabalho e ter um backup. O nome padrão do remoto é origin. Seu repositório local continua funcionando sozinho: o remoto só entra quando você envia ou traz commits.",
  "git-merge":
    "git merge traz os commits de outra branch para a branch em que você está. Se a branch atual não andou, o Git só avança o ponteiro (fast-forward). Se as duas andaram, ele cria um commit de merge com dois pais, juntando as histórias. Você precisa estar na branch que vai receber os commits.",
  gitflow:
    "O GitFlow é um fluxo de trabalho com branches de papéis fixos: main guarda o que foi entregue, develop reúne o trabalho em andamento, feature/* nasce de develop para cada funcionalidade, release/* prepara uma entrega e hotfix/* corrige urgências a partir de main. Ao terminar, cada branch volta com git merge --no-ff.",
  "sincronizacao-remoto":
    "git push envia seus commits para o repositório remoto, e git pull traz para o seu repositório os commits que outras pessoas enviaram. Na primeira vez, use git push -u origin <branch> para vincular sua branch à do remoto. Se o remoto tem commits que você não tem, o push é recusado: faça git pull antes.",
  "git-worktree":
    "git worktree cria outra pasta de trabalho ligada ao mesmo repositório, com uma branch própria aberta nela. Assim você corrige uma urgência sem largar o que está fazendo e sem clonar o projeto de novo. O histórico é compartilhado, e cada branch só pode estar aberta em uma pasta por vez.",
};
