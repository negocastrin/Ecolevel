import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PixelIcon, type PixelIconName } from "./pixel-icon";
import { XpProvider } from "./xp-celebration";

const NAV: { to: string; label: string; icon: PixelIconName }[] = [
  { to: "/dashboard", label: "Painel", icon: "star" },
  { to: "/missions", label: "Missões", icon: "leaf" },
  { to: "/groups", label: "Grupos", icon: "people" },
  { to: "/village", label: "Vila", icon: "house" },
];

interface InstallPrompt extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  useEffect(() => {
    const handler = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  if (!prompt) return null;
  return <button className="btn btn-sm" type="button" onClick={async () => { await prompt.prompt(); setPrompt(null); }}><PixelIcon name="plus" />Instalar app</button>;
}

function SignOutButton() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const signOut = async () => {
    setLoading(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };
  return <button className="btn btn-sm btn-secondary" type="button" disabled={loading} onClick={signOut}>{loading ? "Saindo…" : "Sair"}</button>;
}

function Navigation({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav className={mobile ? "app-bottom-nav" : "app-nav"} aria-label="Navegação principal">
      {NAV.map((item) => (
        <Link key={item.to} to={item.to} className="app-nav-link" activeProps={{ className: "app-nav-link active" }} activeOptions={{ exact: item.to === "/dashboard" }}>
          <PixelIcon name={item.icon} /><span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <XpProvider>
      <div className="app-shell">
        <aside className="app-sidebar">
          <Link to="/dashboard" className="app-brand"><img className="pixel-img" src="/icons/icon-192.png" alt="" />EcoLevel</Link>
          <p className="sidebar-slogan">Pequenas atitudes.<br />Grandes evoluções.</p>
          <Navigation />
          <div className="sidebar-bottom"><InstallButton /><SignOutButton /></div>
        </aside>
        <header className="app-mobile-header">
          <Link to="/dashboard" className="app-brand"><img className="pixel-img" src="/icons/icon-192.png" alt="" />EcoLevel</Link>
          <SignOutButton />
        </header>
        <main className="app-main">{children}</main>
        <Navigation mobile />
      </div>
    </XpProvider>
  );
}
