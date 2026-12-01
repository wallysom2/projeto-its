"use client";

import { useEffect, useReducer, useState } from "react";
import { displayLabel, getConcept } from "@/domain/concepts";
import { currentActivity, SESSION_MINUTES } from "@/tutor/session";
import { initialAppState, reducer, type Screen } from "./appState";
import { DevPanel } from "./dev/DevPanel";
import { AppHeader } from "./ramo/AppHeader";
import { Conceito } from "./screens/Conceito";
import { Inicio } from "./screens/Inicio";
import { Pratica } from "./screens/Pratica";
import { Resumo } from "./screens/Resumo";
import { Revisao } from "./screens/Revisao";

const CONTEXT: Record<Screen, string> = {
  inicio: "Fundamentos de Git",
  conceito: "apresentação",
  pratica: "prática",
  revisao: "revisão",
  resumo: "Resumo da sessão",
};

export function TutorApp() {
  const [state, dispatch] = useReducer(reducer, undefined, () => reducer(initialAppState(), { type: "begin" }));
  const [now, setNow] = useState<number | null>(null);

  // O relógio só começa no navegador, para o HTML do servidor e do cliente coincidirem.
  useEffect(() => {
    dispatch({ type: "startClock", now: Date.now() });
    const demo = new URLSearchParams(window.location.search).get("demo");
    const branchDemo = demo === "git-branch" || window.location.pathname === "/demo/branches";
    if (process.env.NODE_ENV === "development" && (demo === "terminal" || demo === "git-init" || branchDemo)) {
      const conceptId = branchDemo ? "branch" : demo === "git-init" ? "git-init-clone" : "git-add";
      dispatch({ type: "loadTerminalDemo", conceptId, now: Date.now() });
    }
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);

  const { session, screen } = state;
  const activity = currentActivity(session);
  const elapsedMs = now !== null && state.clockSince !== null ? state.clockMs + Math.max(0, now - state.clockSince) : state.clockMs;
  const minutes = now !== null && session.startedAt ? Math.floor(elapsedMs / 60_000) : null;
  const conceptLabel = activity ? displayLabel(getConcept(activity.conceptId)) : session.block ? displayLabel(getConcept(session.block.conceptId)) : null;
  const context = ["conceito", "pratica", "revisao"].includes(screen) && conceptLabel ? `${conceptLabel} · ${CONTEXT[screen]}` : CONTEXT[screen];
  const timeUp =
    state.pomodoroEnabled && minutes !== null && minutes >= SESSION_MINUTES && screen !== "resumo" && !state.timeNoticeDismissed;

  let content: React.ReactNode = null;
  if (screen === "inicio") content = <Inicio state={state} dispatch={dispatch} />;
  else if (screen === "resumo") content = <Resumo state={state} dispatch={dispatch} />;
  else if (screen === "conceito" && session.block)
    content = <Conceito key={session.block.conceptId} conceptId={session.block.conceptId} isTerminal={activity?.kind === "terminal"} dispatch={dispatch} />;
  else if (screen === "revisao" && activity?.kind === "choice") content = <Revisao state={state} activity={activity} dispatch={dispatch} />;
  else if (activity) content = <Pratica key={activity.conceptId} state={state} activity={activity} dispatch={dispatch} />;

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <AppHeader
        context={context}
        minutes={minutes}
        onHome={() => dispatch({ type: "backToMap" })}
        onEnd={screen === "resumo" ? undefined : () => dispatch({ type: "end" })}
        pomodoroEnabled={state.pomodoroEnabled}
        onTogglePomodoro={() => dispatch({ type: "togglePomodoro", now: Date.now() })}
      />
      {timeUp && (
        <div className="flex flex-wrap items-center justify-center gap-3 border-b border-line bg-warning-tint px-6 py-2.5 text-sm" role="status">
          <span>Você completou {SESSION_MINUTES} minutos. Que tal encerrar e ver o resumo?</span>
          <button type="button" className="rm-btn" onClick={() => dispatch({ type: "end" })}>
            Encerrar
          </button>
          <button type="button" className="rm-btn rm-btn--ghost" onClick={() => dispatch({ type: "dismissTimeNotice" })}>
            Continuar
          </button>
        </div>
      )}
      {content}
      {process.env.NODE_ENV === "development" && <DevPanel state={state} dispatch={dispatch} />}
    </div>
  );
}
