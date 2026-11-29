# Worktree

Diagrama do `git worktree`: várias pastas de trabalho, cada uma em sua branch, todas ligadas ao mesmo `.git`.

- O repositório (`.git`) fica à esquerda, em `area-repo-tint`, com os commits como pontos: ele é **um só**.
- Cada worktree é um cartão `surface` com o caminho da pasta e a `BranchRef` da branch em que está.
- As ligações são tracejadas na cor da branch: a pasta não guarda histórico, só aponta para ele.
- `git worktree add` faz o novo cartão deslizar para dentro (`duration-move`).

Use um cenário real na legenda: "corrigir um bug urgente sem largar a feature pela metade". Uma branch só pode estar em uma worktree por vez; se o estudante tentar repetir, mostre isso com `Feedback --error`.
