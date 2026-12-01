// Explicações curtas de cada conceito do MVP (até 70 palavras: a ideia do conceito, sem repetir o summary da apresentação).
import type { ConceptId } from "@/domain/concepts";

export const CONCEPT_INTROS: Partial<Record<ConceptId, string>> = {
  versionamento:
    "Sempre que um projeto passa por várias mãos e várias mudanças, alguém precisa saber o que mudou e conseguir voltar atrás se algo quebrar. O versionamento de código resolve isso guardando cada versão, com autor, data e motivo, para comparar versões, recuperar uma antiga e trabalhar em equipe sem sobrescrever o trabalho dos outros.",
  git:
    "O Git é o sistema de versionamento mais popular entre quem programa. Ele é distribuído: cada cópia do projeto carrega o histórico completo, e por isso o Git roda no seu computador, mesmo sem internet. GitHub é outra coisa, um serviço on-line que hospeda repositórios Git.",
  "repositorio-git":
    "Um repositório Git é um projeto com o histórico controlado pelo Git. Ele reúne os arquivos que você vê e uma pasta oculta, a .git, onde o Git guarda commits e configurações. Se a .git for apagada, o histórico some, mas os arquivos atuais continuam lá.",
  "repositorio-local":
    "O repositório local é aquele que mora no seu computador, e é nele que o trabalho do dia a dia acontece: você edita, prepara mudanças e cria commits sem internet e sem afetar ninguém. Ele funciona sozinho; só depois pode ser ligado a um repositório remoto para compartilhar.",
  "repositorio-remoto":
    "Um repositório remoto é uma cópia do projeto hospedada em outro lugar, como o GitHub, e acessada por uma URL. Serve para compartilhar o trabalho com a equipe e guardar um backup. O Git costuma chamá-lo de origin. Ele só se iguala ao seu repositório local quando alguém envia ou traz commits.",
  "diretorio-trabalho":
    "Pense na pasta do projeto no seu computador, com os arquivos abertos no editor: esse é o diretório de trabalho. Salvar uma mudança aqui não grava nada no histórico; o Git apenas a nota. Arquivos novos aparecem como não rastreados até você pedir ao Git que os acompanhe.",
  "staging-area":
    "A staging area, também chamada de índice, é a bancada onde você monta o próximo commit. Com git add você escolhe quais mudanças entram nela, e o commit grava só o que está ali. Assim cada commit pode ter um propósito claro, como uma correção num commit e um recurso novo em outro.",
  commit:
    "Um commit é uma fotografia do projeto guardada no histórico. Ele registra o que estava na staging area, com mensagem, autor, data e ligação com o commit anterior, e recebe um identificador único, o hash, como a1b2c3d.",
  historico:
    "O histórico é a corrente de commits do projeto: cada um aponta para o anterior e, juntos, contam o que mudou, quando e por quê. O HEAD marca o commit em que você está agora. Mensagens bem escritas fazem o histórico ser lido como uma história, e não como um enigma.",
  "git-init-clone":
    "Há duas formas de começar com Git. git init transforma a pasta atual num repositório novo, criando a .git; os arquivos que já estavam lá ainda não entram no histórico. git clone <url> copia um repositório que já existe no remoto, com todo o histórico, pronto para trabalhar.",
  "git-status":
    "git status é o comando para se orientar. Ele mostra o que está preparado para o próximo commit, o que foi modificado mas ainda não preparado e o que é novo e não rastreado, sem alterar nada no repositório. Rode-o sempre que estiver em dúvida sobre o estado dos arquivos.",
  "git-add":
    "git add leva a versão atual de um arquivo do diretório de trabalho para a staging area. Use git add <arquivo> para um arquivo específico ou git add . para tudo o que é novo ou modificado. Cada mudança feita depois do add precisa de um novo add para entrar no commit.",
  "git-commit":
    "git commit grava no histórico tudo o que está na staging area. A opção -m recebe a mensagem que explica a mudança. Sem nada preparado, não há o que gravar e o Git avisa. Depois do commit, git log mostra o novo commit no topo da lista.",
  branch:
    "Uma branch é um ponteiro leve para um commit, e não uma cópia do projeto. Criar uma abre uma linha de trabalho separada sem mexer nas outras; git switch muda de branch e, a cada commit, só o ponteiro da branch ativa avança.",
  "git-merge":
    "git merge traz para a branch atual o trabalho de outra branch. Se a atual não andou, o Git apenas avança o ponteiro (fast-forward); se as duas andaram, cria um commit de merge com dois pais. Por isso é preciso estar na branch que vai receber os commits.",
  gitflow:
    "O GitFlow dá um papel a cada branch: main guarda o que foi entregue, develop reúne o trabalho em andamento, feature/* nasce de develop para cada funcionalidade, release/* prepara uma entrega e hotfix/* corrige urgências a partir da main. Ao terminar, cada branch volta com git merge --no-ff, que deixa um commit registrando a integração.",
  "sincronizacao-remoto":
    "git push envia seus commits para o remoto; git pull traz para o seu repositório os commits que os outros enviaram. Na primeira vez, git push -u origin <branch> vincula sua branch à do remoto. Se o remoto tiver commits que você não tem, o push é recusado e você faz git pull antes.",
  "git-worktree":
    "git worktree abre outra pasta de trabalho ligada ao mesmo repositório, com uma branch própria aberta nela. Assim você atende uma urgência sem largar o que está fazendo e sem clonar de novo. O histórico é compartilhado, e cada branch só pode estar aberta em uma pasta por vez.",
};
