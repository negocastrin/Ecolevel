import { createFileRoute } from "@tanstack/react-router";
import { MissionForm } from "@/components/mission-form";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/_app/mission-form")({
  head: () => pageHead("Nova missão pessoal | EcoLevel", "Crie uma missão ambiental personalizada para a sua rotina."),
  component: () => <MissionForm />,
});
