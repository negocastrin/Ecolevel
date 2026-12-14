import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () => pageHead("EcoLevel — Pequenas atitudes. Grandes evoluções.", "Entre no EcoLevel, complete missões sustentáveis e construa uma vila virtual mais verde."),
  component: AuthPage,
});
