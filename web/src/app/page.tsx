// Esqueleto da tela do tutor (etapa 1 do plano do MVP).
// As áreas serão preenchidas na etapa 4 (feature/interface-tutor).

function Area({ title, description, className = "" }: { title: string; description: string; className?: string }) {
  return (
    <section
      className={`flex flex-col gap-2 rounded-lg border border-dashed border-zinc-300 p-4 dark:border-zinc-700 ${className}`}
      aria-label={title}
    >
      <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">{title}</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
    </section>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
        <h1 className="text-lg font-semibold">ITS de Git</h1>
        <p className="text-sm text-zinc-500">Aprenda versionamento de código praticando num terminal simulado.</p>
      </header>

      <main className="grid flex-1 grid-cols-1 gap-4 p-6 lg:grid-cols-[minmax(260px,1fr)_minmax(320px,1.2fr)_minmax(360px,1.4fr)]">
        <Area title="Seu progresso" description="Grafo de conceitos com o estado e a pontuação de cada um (spec 01)." />
        <Area title="Tutor" description="Explicação curta, atividade, feedback e dicas graduais (spec 04)." />
        <div className="flex flex-col gap-4">
          <Area title="Terminal" description="Terminal simulado onde você digita comandos Git (spec 03)." className="flex-1" />
          <Area
            title="Repositório"
            description="Diretório de trabalho → staging area → histórico de commits, com animação a cada comando."
            className="flex-1"
          />
        </div>
      </main>
    </div>
  );
}
