import { useEffect, useState } from "react";
import { correctValueNow, isLastOfBlock, isReviewing, reviewReason, reviewSuggestion, WALKTHROUGH_ATTEMPTS } from "@/tutor/session";
import { CONCEPTS, displayLabel, getConcept } from "@/domain/concepts";
import { MASTERY_THRESHOLD } from "@/domain/progress";
import type { Activity } from "@/content/types";
import { Feedback } from "../ramo/Feedback";
import { ChoiceOptions } from "../ramo/ChoiceOptions";
import { Terminal } from "../ramo/Terminal";
import { TutorChat } from "../ramo/TutorChat";
import { ConceptMap } from "../ramo/ConceptMap";
import { MasteryMeter } from "../ramo/MasteryMeter";
import { RepoStage } from "../stage/RepoStage";
import { walkthroughFor } from "../walkthrough";
import { focusFor } from "../stage/stageModel";
import type { Action, AppState } from "../appState";

/** Conceitos em que o grafo de branches ajuda a ver o efeito dos comandos. */
const GRAPH_CONCEPTS = new Set<string>(["branch", "git-merge", "gitflow", "sincronizacao-remoto", "git-worktree"]);

interface Props {
  state: AppState;
  activity: Activity;
  dispatch: (a: Action) => void;
}

/** Aula guiada e questionário na área principal; a conversa com o agente fica no botão flutuante. */
export function Pratica({ state, activity, dispatch }: Props) {
  const { session, evaluation, lastRecord } = state;
  const practiceStarted = state.quizOpen;
  const progress = session.current!;
  const concept = getConcept(activity.conceptId);
  const reviewing = isReviewing(session);
  const review = state.reviewDismissed ? null : reviewSuggestion(session);
  const now = () => Date.now();
  // Quem escolhe "Continuar praticando" não é perguntado de novo neste conceito; o botão
  // "Seguir para o próximo conceito" da coluna do mapa continua disponível (D-029, D-036).
  // Pratica monta uma vez por conceito, então o estado recomeça a cada conceito novo.
  const [keepPracticing, setKeepPracticing] = useState(false);
  const currentScore = session.scores[concept.id];
  const currentLabel = displayLabel(concept);
  const showMasteryChoice = progress.solved && !reviewing && currentScore >= MASTERY_THRESHOLD && !keepPracticing;

  // Pratica monta uma vez por conceito (key em TutorApp): ao entrar num conceito novo, volta
  // ao topo da página para mostrar o mapa e o começo da aula.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // Ao acertar com o conceito consolidado, a escolha entre avançar e continuar aparece ali
  // mesmo, no cartão da atividade, em vez de só na coluna do mapa.
  const masteryChoice = showMasteryChoice && (
    <section className="flex flex-col gap-3 rounded-xl border border-accent/30 bg-accent-tint px-4 py-4" role="status" aria-label="Conceito consolidado">
      <div className="flex flex-col gap-1">
        <strong className="text-sm text-ink">
          Você já consolidou {currentLabel} ({currentScore}/100)!
        </strong>
        <p className="m-0 text-xs leading-5 text-ink-muted">
          Quer seguir para o próximo conceito do mapa ou continuar praticando este para chegar a 100?
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rm-btn rm-btn--primary text-sm" onClick={() => dispatch({ type: "advanceToNextConcept" })}>
          Seguir para o próximo conceito
        </button>
        <button
          type="button"
          className="rm-btn rm-btn--ghost text-sm"
          onClick={() => {
            setKeepPracticing(true);
            dispatch({ type: "next" });
          }}
        >
          Continuar praticando
        </button>
      </div>
    </section>
  );

  const nextOrSkip = showMasteryChoice ? null : progress.solved ? (
    <button type="button" className="rm-btn rm-btn--primary" onClick={() => dispatch({ type: "next" })}>
      {reviewing
        ? "Voltar à aula"
        : currentScore < MASTERY_THRESHOLD && isLastOfBlock(session)
          ? "Continuar questionário"
          : "Próxima questão"}
    </button>
  ) : (
    <div className="flex flex-wrap gap-2">
      {activity.kind === "terminal" && (
        <button type="button" className="rm-btn" onClick={() => dispatch({ type: "verify", now: now() })}>
          Verificar atividade
        </button>
      )}
      {activity.kind === "terminal" && (
        <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "resetTerminal" })}>
          Reiniciar terminal
        </button>
      )}
      <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "skip", now: now() })}>
        Pular atividade
      </button>
    </div>
  );

  const reviewOffer = review && (
    <section className="flex flex-col gap-2 rounded-lg border border-area-stage bg-area-stage-tint px-4 py-3" role="status">
      <strong className="text-sm">Vamos revisar um pré-requisito?</strong>
      <p className="m-0 text-sm leading-6">{reviewReason(session, review)} Depois, você volta a esta atividade.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rm-btn" onClick={() => dispatch({ type: "acceptReview", conceptId: review })}>
          Revisar {displayLabel(getConcept(review))}
        </button>
        <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "dismissReview" })}>
          Continuar
        </button>
      </div>
    </section>
  );

  let activityContent: React.ReactNode;
  if (activity.kind === "choice") {
    activityContent = (
      <>
        <ChoiceOptions
          activity={activity}
          selected={state.selectedOption}
          wrong={evaluation?.outcome === "error" ? state.selectedOption : null}
          solved={progress.solved}
          onSelect={(optionId) => dispatch({ type: "selectOption", optionId })}
        />
        {!progress.solved && (
          <button
            type="button"
            className="rm-btn rm-btn--primary self-start"
            disabled={!state.selectedOption}
            onClick={() => dispatch({ type: "verify", now: now() })}
          >
            Enviar resposta
          </button>
        )}
        {evaluation && lastRecord && <Feedback evaluation={evaluation} record={lastRecord} />}
        {reviewOffer}
        {masteryChoice}
        {nextOrSkip}
      </>
    );
  } else {
    activityContent = (
      <>
        <Terminal
          key={state.activityKey}
          title={state.repo.initialized ? `~/${state.repo.cwd} (${state.repo.head})` : `~/${state.repo.cwd}`}
          lines={state.lines}
          history={state.commands.map((command) => command.input)}
          enabled={!progress.solved}
          disabledMessage="tarefa concluída"
          onRun={(input) => dispatch({ type: "run", input })}
        />
        <RepoStage
          repo={state.repo}
          effects={state.effects}
          effectSeq={state.effectSeq}
          stageSeq={state.stageSeq}
          caption={state.caption}
          stage={state.stage}
          focus={focusFor(activity.conceptId)}
          showBranchGraph={GRAPH_CONCEPTS.has(activity.conceptId)}
        />
        {evaluation && lastRecord && <Feedback evaluation={evaluation} record={lastRecord} />}
        {reviewOffer}
        {!progress.solved && progress.attempts >= WALKTHROUGH_ATTEMPTS && (
          <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface px-4 py-3" aria-label="Caderno passo a passo">
            <div className="flex flex-col gap-1">
              <strong className="text-sm">Caderno passo a passo</strong>
              <p className="m-0 text-sm leading-6 text-ink-muted">
                Depois de {WALKTHROUGH_ATTEMPTS} tentativas, aqui está o caminho completo. Digite cada comando no terminal, na ordem, e
                depois clique em Verificar atividade.
              </p>
            </div>
            <ol className="m-0 flex list-decimal flex-col gap-2.5 pl-5 text-sm leading-6">
              {walkthroughFor(activity).map((step, index) => (
                <li key={index}>
                  <code className="rounded bg-surface-sunk px-1.5 py-0.5 font-mono text-[13px]">{step.command}</code>
                  <span className="block text-ink-muted">{step.text}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
        {masteryChoice}
        {nextOrSkip}
      </>
    );
  }

  const currentIndex = CONCEPTS.findIndex((item) => item.id === concept.id);
  const topics = [...session.presented]
    .filter((id) => id !== concept.id && getConcept(id).inMvp && CONCEPTS.findIndex((item) => item.id === id) < currentIndex)
    .map((id) => ({ id, label: displayLabel(getConcept(id)) }));
  return (
    <main className="mx-auto grid w-full max-w-[1500px] flex-1 grid-cols-1 items-start gap-5 px-4 py-5 sm:px-7 lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="rm-panel flex min-w-0 flex-col gap-4 p-4 sm:p-5" aria-label="Seu progresso de aprendizagem">
        <div className="flex flex-col gap-1">
          <span className="rm-eyebrow">Progresso do aluno</span>
          <h2 className="m-0 text-lg font-semibold">Seu mapa</h2>
        </div>
        <ConceptMap
          focus={concept.id}
          scores={session.scores}
          unlocked={session.unlocked}
          full={false}
          selected={state.selectedConcept}
          onSelect={(conceptId) => dispatch({ type: "selectConcept", conceptId })}
          onRevisit={(conceptId) => dispatch({ type: "visitConcept", conceptId })}
        />
        <button
          type="button"
          className={`rm-btn w-full ${practiceStarted ? "rm-btn--ghost" : "rm-btn--primary"}`}
          onClick={() => dispatch({ type: practiceStarted ? "closeQuiz" : "openQuiz" })}
        >
          {practiceStarted ? "Fechar questionário" : "Fazer questionário"}
        </button>
        <p className="m-0 text-xs text-ink-muted">
          {practiceStarted
            ? "Você pode fechar para voltar à aula. A atividade fica guardada e volta quando você reabrir."
            : "Abra o questionário quando se sentir pronto. Ele aparecerá abaixo da aula."}
        </p>
        {currentScore >= MASTERY_THRESHOLD && (
          <div className="flex flex-col gap-2 rounded-lg bg-accent-tint p-3">
            <p className="m-0 text-xs">Você já consolidou {currentLabel} ({currentScore}/100).</p>
            <button type="button" className="rm-btn rm-btn--primary text-sm" onClick={() => dispatch({ type: "advanceToNextConcept" })}>
              Seguir para o próximo conceito
            </button>
            <p className="m-0 text-xs text-ink-muted">Ou continue respondendo para chegar a 100.</p>
          </div>
        )}
        <div className="border-t border-line pt-4">
          <MasteryMeter label={currentLabel} value={currentScore} />
          <p className="m-0 mt-2 text-xs text-ink-muted">
            Estimativa baseada nas suas respostas, não uma nota. Cada resposta avaliada explica como atualizou este modelo.
          </p>
        </div>
      </aside>
      <div className="min-w-0">
        <TutorChat
          key={concept.id}
          context={{
            conceptId: concept.id,
            concept: currentLabel,
            activityId: activity.id,
            attempts: progress.attempts,
            hintsUsed: progress.hintsUsed,
            outcome: evaluation?.outcome ?? null,
            work:
              activity.kind === "choice"
                ? activity.options.find((option) => option.id === state.selectedOption)?.text ?? ""
                : state.commands
                    .slice(-8)
                    .map((command) => `${command.error ? "Erro" : "Executado"}: ${command.input}`)
                    .join("\n")
                    .slice(0, 1200),
          }}
          topics={topics}
          activityPrompt={activity.prompt}
          activityContent={activityContent}
          hintsRemaining={Math.max(0, activity.hints.length - progress.hintsUsed)}
          hintWorth={correctValueNow(progress)}
          hints={activity.hints}
          practiceStarted={practiceStarted}
          previousConcept={state.previousConcept}
          onStartQuiz={() => dispatch({ type: "openQuiz" })}
          onHint={() => dispatch({ type: "hint", now: now() })}
        />
      </div>
    </main>
  );
}
