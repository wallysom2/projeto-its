# Processo de inception, Git e SDD

> **Status:** processo inicial do projeto  
> **Escopo:** organizar a passagem da ideia do ITS para uma especificação implementável, sem iniciar a implementação neste momento.

## 1. Objetivo do processo

Este documento define como o projeto será conduzido antes e durante a futura implementação:

1. entender o problema educacional;
2. delimitar o domínio;
3. definir o modelo do aluno e o modelo pedagógico;
4. transformar decisões em especificações testáveis;
5. implementar em pequenos incrementos;
6. validar o comportamento técnico e pedagógico;
7. manter histórico das decisões no Git.

O documento principal da primeira etapa é o [briefing](./briefing.md).

## 2. O que é SDD neste projeto

Neste trabalho, **SDD** significa **Spec-Driven Development**: desenvolver a partir de especificações claras, versionadas e verificáveis.

A especificação não será um documento burocrático produzido depois do código. Ela será o acordo de trabalho que conecta a intenção pedagógica ao comportamento esperado do sistema.

### 2.1 Princípios

- Especificar antes de implementar.
- Escrever comportamento observável, não apenas intenção.
- Separar decisões confirmadas de hipóteses.
- Fazer cada requisito ter critérios de aceitação.
- Manter domínio, modelo do aluno e modelo pedagógico coerentes.
- Revisar a especificação quando a evidência contrariar uma hipótese.
- Implementar apenas o que estiver dentro do escopo acordado.

### 2.2 Fluxo SDD

```text
Briefing → Inception → Especificação → Revisão
    ↑                                      ↓
    └── Avaliação ← Testes ← Implementação
```

Para cada capacidade do ITS:

1. registrar o problema e o objetivo;
2. escrever cenários de uso;
3. definir regras e dados necessários;
4. transformar os cenários em critérios de aceitação;
5. revisar a especificação com foco pedagógico e técnico;
6. implementar o menor incremento que satisfaz os critérios;
7. testar comportamento esperado e casos-limite;
8. avaliar evidências e atualizar a especificação, se necessário.

## 3. Fases do projeto

### Fase 0 — Preparação

- criar a estrutura inicial de documentação;
- alinhar objetivo, restrições e forma de trabalho;
- abrir o primeiro registro no Git;
- identificar decisões que dependem do grupo.

**Saída:** briefing e processo inicial.

### Fase 1 — Inception

- escolher domínio e público-alvo;
- definir problema, objetivo de aprendizagem e cenário de uso;
- construir o mapa de conceitos;
- definir a primeira versão do modelo do aluno;
- definir intervenções e regras do modelo pedagógico;
- registrar riscos, ética, privacidade e critérios de sucesso.

**Saída:** briefing aprovado para especificação.

### Fase 2 — Especificação SDD

- dividir o produto em capacidades pequenas;
- criar uma especificação por capacidade;
- escrever cenários no formato Dado/Quando/Então;
- definir entradas, saídas, regras, estados e erros;
- mapear cada requisito a um teste ou evidência de validação;
- revisar inconsistências entre as especificações.

**Saída:** backlog especificado e pronto para implementação.

### Fase 3 — Implementação incremental

- selecionar uma especificação priorizada;
- criar uma branch de trabalho;
- implementar apenas o necessário;
- manter o modelo pedagógico e o comportamento observável alinhados;
- atualizar documentação diretamente relacionada;
- executar testes e revisão antes do merge.

**Saída:** incremento integrado e demonstrável.

### Fase 4 — Avaliação

- verificar critérios de aceitação;
- testar cenários normais e casos-limite;
- observar qualidade do feedback e das recomendações;
- avaliar se o modelo do aluno está coerente com as evidências;
- registrar limitações e próximos experimentos.

**Saída:** evidências, decisões revisadas e próximo ciclo priorizado.

## 4. Artefatos de trabalho

| Artefato | Finalidade | Momento |
|---|---|---|
| `docs/briefing.md` | Registrar a visão, domínio e modelos do ITS | Inception |
| `docs/processo.md` | Registrar o processo de trabalho | Inception e execução |
| Especificação de capacidade | Descrever um comportamento implementável | Antes de codificar |
| Cenários de aceitação | Tornar o comportamento verificável | Durante a especificação |
| Registro de decisões | Preservar motivos e mudanças de direção | Sempre que uma decisão mudar |
| Evidências de avaliação | Verificar comportamento e hipótese pedagógica | Após cada incremento |

As especificações futuras poderão ser organizadas em `docs/specs/`, mantendo nomes orientados à capacidade, por exemplo:

```text
docs/
├── briefing.md
├── processo.md
└── specs/
    ├── diagnostico-inicial.md
    ├── feedback-e-dicas.md
    └── recomendacao-de-atividade.md
```

## 5. Modelo de uma especificação SDD

Cada especificação deve conter, no mínimo:

```markdown
# Nome da capacidade

## Objetivo
Qual problema educacional esta capacidade resolve?

## Contexto
Quais conceitos, usuários e estados estão envolvidos?

## Regras
- Regra observável 1
- Regra observável 2

## Cenários de aceitação
### Cenário: descrição
- Dado que ...
- Quando ...
- Então ...

## Dados e privacidade
Quais dados entram, saem e por que são necessários?

## Fora de escopo
O que esta capacidade não deve fazer?

## Evidência de validação
Como saberemos que o comportamento está correto e pedagogicamente adequado?
```

## 6. Fluxo Git inicial

O Git será usado para manter a evolução rastreável, principalmente das decisões de produto e das especificações.

### 6.1 Primeiro fluxo

Quando o repositório for inicializado, o fluxo recomendado será:

```bash
git init
git add docs/briefing.md docs/processo.md
git commit -m "docs: criar briefing e processo do ITS"
```

Se o projeto remoto já existir, configurar o remoto e publicar a branch principal conforme o ambiente da equipe:

```bash
git remote add origin <URL_DO_REPOSITORIO>
git branch -M main
git push -u origin main
```

`<URL_DO_REPOSITORIO>` é um marcador intencional e não deve ser substituído por credenciais ou valores inventados.

### 6.2 Branches

- `main`: versão integrada e demonstrável.
- `docs/<tema>`: ajustes de briefing, processo ou especificações.
- `feat/<capacidade>`: implementação de uma capacidade especificada.
- `test/<capacidade>`: testes ou experimentos de validação.
- `fix/<problema>`: correção de comportamento já integrado.

Exemplos:

```bash
git switch -c docs/definir-dominio
git switch -c feat/feedback-e-dicas
```

### 6.3 Commits

Os commits devem ser pequenos, coerentes e descrever uma unidade de mudança. Sugestão de prefixos:

- `docs:` documentação e decisões;
- `spec:` novas especificações ou mudanças de critérios;
- `feat:` nova capacidade;
- `test:` testes e evidências;
- `fix:` correção;
- `refactor:` reorganização sem mudança de comportamento.

Exemplos:

```text
docs: delimitar domínio de matemática básica
spec: definir cenários de feedback graduado
feat: implementar atualização do estado do conceito
test: cobrir recomendação após erro conceitual
```

Não usar commits para esconder decisões incompletas. Se uma hipótese mudar, registrar o motivo na documentação e fazer um commit identificável.

### 6.4 Pull requests e revisão

Cada mudança relevante deve ser revisada antes de entrar em `main`. A descrição da mudança deve informar:

- qual especificação atende;
- qual comportamento foi alterado;
- quais testes ou evidências foram executados;
- quais limitações permanecem;
- se houve mudança no briefing ou no modelo pedagógico.

Checklist mínimo:

- [ ] A mudança atende a uma especificação existente.
- [ ] Os critérios de aceitação estão verificáveis.
- [ ] Os testes correspondentes foram executados.
- [ ] O comportamento não cria uma recomendação pedagógica sem justificativa.
- [ ] A documentação diretamente relacionada foi atualizada.
- [ ] Não foram adicionados dados desnecessários ou sensíveis.

## 7. Priorização da inception

A ordem inicial de trabalho será:

1. escolher o domínio;
2. definir estudante-alvo e objetivo de aprendizagem;
3. construir o mapa de conceitos;
4. definir a evidência de domínio;
5. descrever o modelo do aluno;
6. selecionar intervenções pedagógicas;
7. escrever os primeiros cenários SDD;
8. revisar escopo, riscos e critérios de avaliação.

Uma etapa só deve ser considerada concluída quando houver uma saída documentada e uma decisão explícita sobre as perguntas pendentes.

## 8. Critérios de pronto

### Para uma decisão da inception

- [ ] Existe uma justificativa ou hipótese.
- [ ] O impacto no domínio, aluno ou pedagogia foi analisado.
- [ ] A decisão é compreensível por alguém que não participou da conversa.
- [ ] As perguntas em aberto estão registradas.

### Para uma especificação

- [ ] O objetivo pedagógico está claro.
- [ ] O comportamento é observável.
- [ ] Há cenários de aceitação.
- [ ] Casos de erro e limites estão descritos.
- [ ] Dados necessários e sua finalidade estão explícitos.
- [ ] Existe uma forma de validar a hipótese.

### Para um incremento implementado

- [ ] A especificação correspondente foi revisada.
- [ ] Os testes passaram.
- [ ] A alteração foi revisada por outra pessoa ou pelo processo definido pela equipe.
- [ ] A documentação está consistente.
- [ ] O commit ou pull request explica a mudança.

## 9. Próxima sessão de trabalho

Essa decisão foi tomada: o domínio será **Git e versionamento de código** e o público-alvo
será formado por **pessoas com interesse em programação**. A próxima sessão deve definir:

- a revisão final dos pré-requisitos do grafo;
- as fontes bibliográficas específicas de cada conceito;
- os cenários SDD para o terminal simulado;
- os critérios de aceitação das visualizações de branches, commits, merges e worktrees.

Ao final da próxima sessão, atualizar a seção **3. Domínio de conhecimento**, as perguntas e
decisões pendentes, o primeiro mapa de conceitos e a prioridade do primeiro cenário SDD.

As responsabilidades individuais serão divididas pela equipe fora deste documento durante o
desenvolvimento. A visualização HTML/CSS do grafo é um artefato de documentação da inception,
não a implementação do ITS.
