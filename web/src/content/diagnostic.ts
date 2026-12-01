import type { ConceptId } from "@/domain/concepts";

export interface DiagnosticQuestion {
  id: string;
  conceptId: ConceptId;
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
}

export const DIAGNOSTIC_QUESTIONS: readonly DiagnosticQuestion[] = [
  {
    id: "diag-versionamento",
    conceptId: "versionamento",
    prompt: "Qual é o principal objetivo de um sistema de controle de versão?",
    options: [
      { id: "a", text: "Compilar o código-fonte automaticamente para produção" },
      { id: "b", text: "Registrar alterações ao longo do tempo, permitindo recuperar versões e colaborar sem sobrescrever arquivos" },
      { id: "c", text: "Substituir backups em nuvem e hospedar bancos de dados" },
    ],
    correctOptionId: "b",
  },
  {
    id: "diag-git",
    conceptId: "git",
    prompt: "O que diferencia o Git de sistemas centralizados antigos como o SVN?",
    options: [
      { id: "a", text: "O Git é distribuído: cada desenvolvedor possui uma cópia completa do histórico localmente" },
      { id: "b", text: "O Git funciona exclusivamente conectado à internet via GitHub" },
      { id: "c", text: "O Git salva apenas a última versão de cada arquivo" },
    ],
    correctOptionId: "a",
  },
  {
    id: "diag-repo-local",
    conceptId: "repositorio-local",
    prompt: "Onde o Git armazena todo o histórico e os metadados de um projeto versionado na sua máquina?",
    options: [
      { id: "a", text: "Na pasta oculta .git na raiz do projeto" },
      { id: "b", text: "No arquivo package.json" },
      { id: "c", text: "Apenas na memória RAM enquanto o terminal está aberto" },
    ],
    correctOptionId: "a",
  },
  {
    id: "diag-staging",
    conceptId: "staging-area",
    prompt: "Para que serve a Staging Area (Index) no fluxo de trabalho do Git?",
    options: [
      { id: "a", text: "Para apagar arquivos que não serão enviados ao servidor" },
      { id: "b", text: "Para preparar e selecionar exatamente quais alterações farão parte do próximo commit" },
      { id: "c", text: "Para executar testes unitários antes de abrir o editor" },
    ],
    correctOptionId: "b",
  },
  {
    id: "diag-commit",
    conceptId: "commit",
    prompt: "O que um commit representa no Git?",
    options: [
      { id: "a", text: "O envio imediato das alterações para um repositório remoto" },
      { id: "b", text: "Um retrato (snapshot) imutável das alterações preparadas, identificado por um hash único" },
      { id: "c", text: "A criação automática de uma nova branch paralela" },
    ],
    correctOptionId: "b",
  },
];
