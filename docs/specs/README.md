# Índice de especificações

Specs do MVP do ITS de Git (decisões D-016 a D-027 no [briefing](../briefing.md)).
O fluxo de trabalho está em [`processo.md`](../processo.md).

| # | Spec | Prioridade | Status | Branch | PR |
|---|---|---|---|---|---|
| 01 | [Grafo de progresso](./01-grafo-progresso.md) | P1 | Aprovada — implementada (`web/src/domain`) | `feature/esqueleto-dominio` | #2 |
| 02 | [Modelo do aluno](./02-modelo-aluno.md) | P1 | Aprovada — implementada (`web/src/domain`) | `feature/esqueleto-dominio` | #2 |
| 03 | [Terminal e simulador de Git](./03-simulador-git.md) | P1 | Aprovada — implementada (`web/src/simulator`) | `feature/esqueleto-dominio` | #2 |
| 04 | [Atividades, feedback e recomendação](./04-atividades-feedback.md) | P1 | Aprovada — blocos e revisão revistos (D-020, D-021) | `feature/telas-ramo` | — |
| 05 | [Telas da sessão](./05-telas-sessao.md) | P1 | Rascunho — implementada, aguardando revisão | `feature/telas-ramo` | — |
| 06 | [Palco animado do repositório](./06-palco-animado.md) | P2 | Rascunho — protótipo funcional | `feature/palco-animado` | — |
| 07 | [Chat com agente tutor](./07-chat-tutor.md) | P1 | Aprovada — comportamento atualizado; validação pendente | `feature/chat-tutor` | — |

## Ordem de implementação

1. Esqueleto Next.js + Vitest (`feature/esqueleto-next`).
2. Domínio puro e testado: grafo (01), modelo do aluno (02), simulador (03)
   (`feature/dominio`).
3. Conteúdo das atividades (04) (`feature/atividades`).
4. Interface do tutor (01–04) (`feature/interface-tutor`).

## Próximas specs (fora do MVP)

- Diagnóstico inicial.
- Branch e `git merge`.
- Repositório remoto, `git clone`, `git push` e `git pull`.
- GitFlow.
- `git worktree`.
