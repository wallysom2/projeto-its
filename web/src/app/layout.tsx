import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Tipografia do Ramo (docs/design-system/README.md): display, interface e código.
const display = Bricolage_Grotesque({ variable: "--nf-display", subsets: ["latin", "latin-ext"], axes: ["opsz"] });
const sans = Instrument_Sans({ variable: "--nf-sans", subsets: ["latin", "latin-ext"] });
const mono = JetBrains_Mono({ variable: "--nf-mono", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Ramo · Fundamentos de Git",
  description: "Tutor inteligente para aprender Git e versionamento de código",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      // Extensões do navegador (ex.: gravadores de tela) adicionam atributos ao <html>
      // antes da hidratação; isso evita o aviso sem esconder erros do resto da página.
      suppressHydrationWarning
      className={`${display.variable} ${sans.variable} ${mono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
