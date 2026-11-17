# Processo — ITS de Git

> **Status:** processo inicial do projeto
> **Metodologia:** SDD (Spec-Driven Development)
> **Escopo:** conduzir o projeto do pré-projeto à implementação e avaliação do ITS sem
> iniciar código antes de existir uma especificação aprovada.

Este documento define **como** o grupo trabalha. O [briefing](./briefing.md) define
**o que** será construído. As especificações em `docs/specs/` detalham cada capacidade
implementável.

## 1. Princípios de trabalho

- Especificar antes de implementar.
- Escrever comportamento observável, não apenas intenções.
- Manter separadas decisões confirmadas, hipóteses e pendências.
- Fazer cada requisito possuir um critério de aceitação verificável.
- Implementar em incrementos pequenos e demonstráveis.
- Preservar a coerência entre domínio, modelo do aluno e modelo pedagógico.
- Revisar a especificação quando os testes ou a avaliação contrariarem uma hipótese.
- Não incluir capacidades fora do escopo acordado.
- Não armazenar dados desnecessários ou sensíveis.

## 2. Fluxo obrigatório do SDD

Todo trabalho, incluindo novas capacidades, correções e refatorações, segue esta ordem:

```text
Briefing → Spec → Plano → Código → Validação → Integração
```

### 2.1 Briefing

O briefing registra o problema educacional, o público, os objetivos de aprendizagem,
o grafo, o modelo do aluno, o modelo pedagógico, o fluxo de uso e os limites do ITS.

Uma decisão só deve ser tratada como confirmada quando estiver registrada no briefing
ou no registro de decisões.

### 2.2 Spec

Antes de escrever código, o grupo deve criar ou atualizar uma especificação para a
capacidade. A spec deve conter:

- objetivo pedagógico e problema que resolve;
- contexto, usuário e estado inicial;
- jornada ou fluxo de uso;
- regras observáveis;
- entradas, saídas e estados intermediários;
- tratamento de erros e casos-limite;
- dados necessários e finalidade de cada dado;
- fora de escopo;
- cenários de aceitação;
- evidência técnica e pedagógica de validação.

A spec deve ser revisada e aprovada pelo grupo antes do plano e da implementação.
Se houver rejeição ou ambiguidade, a spec deve ser ajustada antes de prosseguir.

### 2.3 Plano

Com a spec aprovada, o trabalho deve ser dividido em tarefas atômicas:

- cada tarefa deve ter objetivo e critério de aceitação próprios;
- a ordem deve respeitar as dependências;
- cada tarefa deve alterar somente os arquivos necessários;
- tarefas devem ser pequenas o suficiente para uma revisão clara;
- o plano deve indicar os testes ou evidências esperados.

O grupo deve aprovar o plano antes de iniciar o código. Um plano rejeitado deve ser
revisado, não executado parcialmente.

### 2.4 Código

Com spec e plano aprovados:

- ler os arquivos relevantes antes de editar;
- implementar uma tarefa por vez;
- alterar apenas o escopo da tarefa atual;
- reutilizar padrões e helpers já existentes;
- atualizar documentação diretamente relacionada;
- não introduzir decisões pedagógicas que não estejam documentadas;
- registrar erros explicitamente, sem ocultar falhas com valores padrão indevidos.

### 2.5 Validação

Após cada tarefa:

1. executar os testes e verificações adequados;
2. testar os cenários de aceitação da spec;
3. testar casos-limite e respostas inválidas;
4. verificar o impacto no modelo do aluno e nas recomendações;
5. registrar a evidência obtida;
6. corrigir falhas antes de integrar.

A capacidade só está pronta quando os critérios de aceitação forem verificáveis e a
documentação estiver consistente com o comportamento implementado.

### 2.6 Integração

Depois da validação:

- revisar a mudança por Pull Request;
- confirmar que a implementação atende à spec;
- confirmar que os testes foram executados;
- registrar limitações que permanecerem;
- integrar somente após a revisão do grupo;
- atualizar o índice ou o status da spec.

## 3. Estrutura das especificações

As specs devem ficar em `docs/specs/`, com um arquivo Markdown por capacidade e um
índice em `docs/specs/README.md`.

Exemplos de capacidades:

```text
docs/
├── briefing.md
├── processo.md
└── specs/
    ├── README.md
    ├── diagnostico-inicial.md
    ├── modelo-do-aluno.md
    ├── feedback-e-dicas.md
    ├── recomendacao-de-atividade.md
    └── terminal-simulado.md
```

Modelo mínimo:

```markdown
# Nome da capacidade

## Prioridade e status

## Objetivo

## Contexto

## Jornada do usuário

## Regras

## Dados e estados

## Tratamento de erros e limites

## Cenários de aceitação

### Cenário: descrição
- Dado que ...
- Quando ...
- Então ...

## Fora de escopo

## Evidência de validação
```

O índice deve informar a prioridade, o status, a branch ativa e o Pull Request
relacionado, quando houver. Uma spec concluída deve ser marcada como concluída no
índice sem apagar seu histórico de decisões.

## 4. Fases do projeto

### Fase 1 — Inception e pré-projeto

- fechar o público e o domínio;
- revisar o grafo e seus pré-requisitos;
- definir os objetivos de aprendizagem;
- definir o modelo do aluno e a regra de atualização;
- selecionar as teorias e vinculá-las a funcionalidades;
- definir o fluxo, os limites e os critérios de sucesso;
- registrar as decisões no briefing.

**Saída:** briefing aprovado para especificação.

### Fase 2 — Especificação

- dividir o ITS em capacidades;
- criar as specs prioritárias;
- escrever cenários de aceitação;
- definir dados, estados, erros e evidências;
- revisar dependências e inconsistências entre specs.

**Saída:** backlog de specs priorizado e pronto para implementação.

### Fase 3 — Implementação incremental

- selecionar a próxima spec aprovada;
- criar a branch correspondente;
- executar o plano em tarefas atômicas;
- validar cada tarefa;
- abrir Pull Request.

**Saída:** incremento demonstrável e revisado.

### Fase 4 — Avaliação

- executar os cenários normais e de erro;
- verificar as pontuações do modelo do aluno;
- testar os casos de aluno que acerta, erra e tem desempenho misto;
- verificar recomendações e pré-requisitos;
- avaliar clareza do feedback e das visualizações;
- registrar limitações e mudanças necessárias.

**Saída:** evidências para o relatório e decisões para o próximo ciclo.

## 5. Gitflow do projeto

O repositório usará o seguinte fluxo:

```text
main ← develop ← feature/<capacidade>
```

### 5.1 Branches

| Branch | Finalidade |
|---|---|
| `main` | Versão integrada, estável e demonstrável |
| `develop` | Base de integração do desenvolvimento |
| `feature/<capacidade>` | Implementação de uma spec ou capacidade |
| `docs/<tema>` | Alteração de briefing, processo ou documentação |
| `test/<capacidade>` | Testes e experimentos de validação |
| `fix/<problema>` | Correção de comportamento já integrado |

Não é permitido trabalhar diretamente em `main` ou `develop`.

### 5.2 Fluxo de uma capacidade

1. Confirmar que existe uma spec aprovada.
2. Atualizar a base local de `develop`.
3. Criar uma branch específica para a capacidade.
4. Executar o plano e validar as tarefas.
5. Fazer commits pequenos e coerentes.
6. Publicar a branch.
7. Abrir Pull Request para `develop`.
8. Aguardar revisão de pelo menos outro integrante.
9. Corrigir os apontamentos e atualizar os testes, quando necessário.
10. Integrar em `develop` após aprovação.
11. Promover para `main` somente quando o incremento estiver demonstrável e validado.

Exemplo:

```bash
git switch develop
git pull --ff-only
git switch -c feature/terminal-simulado

# implementar e validar a capacidade
git add <arquivos-especificos>
git commit -m "feat(terminal): simular comando de criação de branch"
git push -u origin feature/terminal-simulado
```

O merge de uma feature para `develop` deve ocorrer pelo Pull Request. Não fazer merge
local direto em `main` ou `develop`.

### 5.3 Commits

Os commits devem representar uma unidade coerente de mudança e não devem esconder
decisões incompletas.

Prefixos recomendados:

- `docs:` documentação e decisões;
- `spec:` criação ou alteração de especificação;
- `feat:` nova capacidade;
- `test:` testes e evidências;
- `fix:` correção;
- `refactor:` reorganização sem mudança de comportamento.

Exemplos:

```text
docs: definir público e duração da sessão
spec: descrever atualização do modelo do aluno
feat(tutor): recomendar revisão de pré-requisito
test(modelo): validar pontuação após uso de dica
```

Quando uma hipótese mudar, registrar o motivo no briefing, na spec ou no registro de
decisões e criar um commit identificável.

### 5.4 Revisão por Pull Request

Toda mudança relevante deve informar:

- qual spec atende;
- qual comportamento foi alterado;
- quais testes ou evidências foram executados;
- quais limitações permanecem;
- se briefing, grafo, modelo do aluno ou modelo pedagógico foram alterados.

Checklist mínimo:

- [ ] A mudança atende a uma spec aprovada.
- [ ] O critério de aceitação é verificável.
- [ ] Os testes correspondentes foram executados.
- [ ] O comportamento respeita os pré-requisitos.
- [ ] A recomendação pedagógica possui justificativa.
- [ ] A documentação diretamente relacionada foi atualizada.
- [ ] Não foram adicionados dados desnecessários ou sensíveis.

## 6. Critérios de pronto

### Uma decisão

- [ ] Possui justificativa ou hipótese explícita.
- [ ] Seu impacto pedagógico e técnico foi analisado.
- [ ] Está registrada de forma compreensível.
- [ ] Pendências relacionadas estão identificadas.

### Uma spec

- [ ] O objetivo pedagógico está claro.
- [ ] O comportamento é observável.
- [ ] Há regras e cenários de aceitação.
- [ ] Casos de erro e limites estão descritos.
- [ ] Dados necessários e finalidade estão explícitos.
- [ ] Existe uma forma de validar a hipótese.

### Um incremento

- [ ] A spec e o plano foram aprovados.
- [ ] As tarefas foram implementadas sem ampliar o escopo.
- [ ] Os testes passaram.
- [ ] Os cenários de aceitação foram verificados.
- [ ] A mudança foi revisada por outro integrante.
- [ ] O Pull Request explica a alteração e as limitações.

## 7. Próximo ciclo

Antes de iniciar a implementação, o grupo deve:

1. finalizar a revisão do grafo;
2. registrar as fontes específicas dos conceitos;
3. criar o índice de specs;
4. escrever e aprovar a spec do diagnóstico inicial;
5. escrever e aprovar a spec do modelo do aluno;
6. só então iniciar a primeira branch de implementação.
