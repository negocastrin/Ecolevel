import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/auth")({
  head: () => pageHead("Entrar ou criar conta | EcoLevel", "Acesse sua conta EcoLevel ou cadastre-se para começar suas missões e evoluir sua vila."),
  component: AuthPage,
});
