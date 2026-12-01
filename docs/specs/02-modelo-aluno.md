# Modelo do aluno

## Prioridade e status

- **Prioridade:** P1 (MVP)
- **Status:** aprovada (PR #1)
- **Decisões relacionadas:** D-003, D-014, D-025, D-028

## Objetivo

Manter uma estimativa explicável do domínio de cada conceito, atualizada a cada evidência,
para que o tutor escolha a próxima intervenção e explique ao estudante por que a escolheu.

## Modelo aberto do aprendiz (OLM)

O modelo é apresentado ao estudante por meio do mapa de conceitos, da barra de domínio do
conceito atual, do feedback que explica cada mudança e do resumo da sessão. O estudante pode
inspecionar estados, estimativas, pré-requisitos e evidências. No MVP, esse acesso é
transparente e somente para leitura: a pontuação continua sendo atualizada pelas regras
determinísticas, sem edição direta pelo estudante.

Essa exposição apoia metacognição e autorregulação: o estudante monitora o progresso,
identifica o que quer rever e escolhe quando está pronto para tentar a atividade. A
estimativa deve ser descrita como estimativa de domínio, nunca como nota ou diagnóstico.

## Contexto

Implementa exatamente a regra do briefing §4.4. A pontuação é uma estimativa para orientar
o protótipo, não uma medida psicométrica.

## Jornada do usuário

1. O estudante responde a uma atividade (spec 04).
2. O tutor classifica o resultado como um evento.
3. O modelo aplica a alteração correspondente à pontuação do conceito da atividade.
4. O estudante vê a mudança ("Commit: 35 → 75, +40 por acerto sem dica") e o novo estado
   no grafo.

## Regras

1. Toda pontuação começa em 0 e fica sempre no intervalo 0–100 (*clamp*).
2. Tabela de eventos:

   | Evento | Identificador | Alteração |
   |---|---|---:|
   | Resposta correta sem dica | `correct_no_hint` | +40 |
   | Resposta correta após uma dica | `correct_one_hint` | +25 |
   | Resposta correta após duas ou mais dicas | `correct_many_hints` | +15 |
   | Resposta correta só depois de uma verificação sem acerto na mesma atividade | `correct_after_error` | +15 |
   | Resposta parcialmente correta | `partial` | +15 |
   | Erro na primeira tentativa, sem dica | `error_first_try` | −10 |
   | Erro após dica ou após outra tentativa | `error_after_help` | −5 |
   | Pedido de dica, explicação ou nova tentativa | `help_request` | 0 |

   Valores revistos por D-028: como cada conceito do MVP tem só 2 ou 3 atividades (D-018),
   acertar sem dica todas as atividades disponíveis já deve alcançar o limiar de domínio (80).

3. O evento depende do histórico da atividade atual (um acerto depois de qualquer verificação
   sem acerto é sempre `correct_after_error`, mesmo sem dicas — D-034):
   - "dicas usadas" = número de dicas abertas nesta atividade;
   - "primeira tentativa" = nenhuma verificação anterior nesta atividade.
4. Um erro é `error_first_try` só quando é a primeira verificação e nenhuma dica foi aberta.
   Nos demais casos, é `error_after_help`.
5. Cada evento altera a pontuação de um único conceito: o conceito da atividade.
6. Limiares: < 50 "Não pronto"; 50–79 "Em desenvolvimento"; ≥ 80 "Apto para avançar".
   A liberação de dependentes usa ≥ 70 nos pré-requisitos (spec 01).
7. Todo evento aplicado é registrado no histórico da sessão com: conceito, atividade,
   evento, pontuação antes e depois, horário.
8. Cada mudança gera uma explicação em linguagem simples, por exemplo:
   "+25 porque você acertou depois de uma dica".

## Dados e estados

- `scores: Record<conceptId, number>` — finalidade: decidir liberação e recomendação.
- `history: EvidenceRecord[]` — finalidade: explicar mudanças e apoiar a avaliação do
  protótipo.
- Não se coleta nome, e-mail, idade nem nenhum dado sensível (briefing §4.2).
- Tempo de resolução não é usado no MVP.

## Tratamento de erros e limites

- Evento desconhecido → erro explícito (não aplicar alteração padrão silenciosa).
- Conceito desconhecido → erro explícito.
- Limitações conhecidas (briefing §4.4): não mede esquecimento, conta chute como acerto e
  trata atividades de dificuldades diferentes da mesma forma.

## Cenários de aceitação

### Cenário: aluno que acerta
- Dado que "Commit" tem 0
- Quando o estudante acerta 3 atividades sem dica
- Então a pontuação passa por 40, 80, 100
- E o conceito está "Apto para avançar" a partir da 2ª

### Cenário: teto
- Dado que "Commit" tem 95
- Quando ocorre `correct_no_hint`
- Então a pontuação fica em 100

### Cenário: aluno que erra
- Dado que "Commit" tem 3
- Quando ocorre `error_first_try`
- Então a pontuação fica em 0 (não negativa)

### Cenário: desempenho misto
- Dado que "Commit" tem 40
- Quando o estudante erra na primeira tentativa (−10 → 30), abre uma dica (0 → 30) e acerta
  (+25 → 55)
- Então a pontuação final é 55 e o histórico tem 3 registros

### Cenário: erro depois de dica
- Dado que o estudante abriu uma dica antes de responder
- Quando erra na primeira verificação
- Então o evento é `error_after_help` (−5)

### Cenário: estudante inspeciona o próprio modelo
- Dado que uma resposta alterou a pontuação de "Commit"
- Quando o estudante consulta o mapa ou a barra de domínio
- Então vê a estimativa atual, o estado do conceito e o motivo da última mudança
- E a interface esclarece que a pontuação é uma estimativa, não uma nota

## Fora de escopo

- Modelos probabilísticos (BKT etc.).
- Esquecimento ou decaimento com o tempo.
- Persistência entre sessões.

## Evidência de validação

- Testes automatizados de todos os cenários acima e de cada linha da tabela.
- Simulação de três perfis (acerta, erra, misto) registrada no relatório.
