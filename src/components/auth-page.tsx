import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { VillageCanvas } from "./village-canvas";
import { PixelIcon } from "./pixel-icon";

function authErrorMessage(error: { code?: string | undefined; status?: number | undefined; message: string }, mode: "login" | "register") {
  if (error.status === 429 || error.code === "over_request_rate_limit" || error.code === "over_email_send_rate_limit") {
    return "Muitas tentativas seguidas. Aguarde um minuto e tente novamente.";
  }
  if (mode === "register") {
    if (error.code === "weak_password" || error.message.toLowerCase().includes("weak")) {
      return "Essa senha é muito comum e fácil de adivinhar. Escolha outra, misturando letras, números e símbolos.";
    }
    if (error.code === "user_already_exists" || error.code === "email_exists" || error.message.includes("already")) {
      return "Este e-mail já está cadastrado. Use a aba Entrar.";
    }
    return "Não foi possível criar sua conta. Tente novamente.";
  }
  if (error.code === "invalid_credentials") {
    return "E-mail ou senha incorretos. Se o cadastro mostrou algum erro, a conta ainda não foi criada: use a aba Cadastrar.";
  }
  return "Não foi possível entrar agora. Tente novamente em instantes.";
}

export function AuthPage() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { redirect?: string };
  const destination = search.redirect?.startsWith("/") && !search.redirect.startsWith("//") ? search.redirect : "/dashboard";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [showResend, setShowResend] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ href: destination, replace: true });
    });
  }, [navigate]);

  const resendConfirmation = async () => {
    setError("");
    setSuccess("");
    if (!email.includes("@")) {
      setError("Informe o e-mail usado no cadastro para reenviar a confirmação.");
      return;
    }
    setResendLoading(true);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setResendLoading(false);
    if (resendError) {
      setError("Não foi possível reenviar agora. Aguarde um minuto e tente novamente.");
      return;
    }
    setSuccess("Enviamos uma nova confirmação. Abra o e-mail mais recente e clique no link para liberar seu acesso.");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setShowResend(false);
    if (!email.includes("@")) return setError("Informe um e-mail válido.");
    if (mode === "register") {
      if (name.trim().length < 2) return setError("Informe seu nome.");
      if (password.length < 8) return setError("A senha deve ter pelo menos 8 caracteres.");
      if (password !== confirm) return setError("As senhas não coincidem.");
    }
    setLoading(true);
    if (mode === "login") {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) {
        if (authError.code === "email_not_confirmed") {
          setError("Seu e-mail ainda não foi confirmado. Abra a mensagem que enviamos e clique no link de confirmação.");
          setShowResend(true);
        } else {
          setError(authErrorMessage(authError, "login"));
        }
        setLoading(false);
        return;
      }
      await navigate({ href: destination });
      return;
    }
    const { data, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim() }, emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (authError) {
      setError(authErrorMessage(authError, "register"));
      return;
    }
    if (data.user && data.user.identities?.length === 0) {
      setError("Este e-mail já está cadastrado. Use a aba Entrar.");
      return;
    }
    if (!data.session) {
      setSuccess("Conta criada! Abra o e-mail que enviamos para confirmar seu cadastro e depois entre no EcoLevel.");
      setShowResend(true);
      setMode("login");
      return;
    }
    await navigate({ href: destination });
  };

  return (
    <div className="auth-page">
      <section className="auth-showcase" aria-label="Apresentação do EcoLevel">
        <div className="auth-showcase-content">
          <div className="app-brand"><img className="pixel-img" src="/icons/icon-192.png" alt="" />EcoLevel</div>
          <h1>Sua atitude de hoje constrói o mundo de amanhã.</h1>
          <p>Complete missões sustentáveis, evolua sua comunidade e cultive novos hábitos — um passo de cada vez.</p>
          <div className="village-frame"><VillageCanvas stage={3} /></div>
          <div className="progress-meta"><span className="tag tag-light"><PixelIcon name="house" />Vila em evolução</span><span className="xp-text">ETAPA 3/3</span></div>
        </div>
      </section>
      <main className="auth-form-side">
        <div className="panel auth-card">
          <div className="auth-logo"><img className="pixel-img" src="/icons/icon-192.png" alt="Broto do EcoLevel" />EcoLevel</div>
          <p className="auth-slogan">Pequenas atitudes. Grandes evoluções.</p>
          <div className="auth-tabs" role="tablist" aria-label="Acesso à conta">
            <button className={mode === "login" ? "auth-tab active" : "auth-tab"} type="button" role="tab" aria-selected={mode === "login"} onClick={() => { setMode("login"); setError(""); setShowResend(false); }}>Entrar</button>
            <button className={mode === "register" ? "auth-tab active" : "auth-tab"} type="button" role="tab" aria-selected={mode === "register"} onClick={() => { setMode("register"); setError(""); setSuccess(""); setShowResend(false); }}>Cadastrar</button>
          </div>
          {success ? <p className="panel panel-success" role="status">{success}</p> : null}
          <form onSubmit={submit} noValidate>
            {mode === "register" ? <label className="form-label">Nome<input className="form-input" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={60} required /></label> : null}
            <label className="form-label">E-mail<input className="form-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
            <label className="form-label">Senha<input className="form-input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required /></label>
            {mode === "register" ? <label className="form-label">Confirmar senha<input className="form-input" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" required /></label> : null}
            <p className="form-error" role="alert">{error}</p>
            {showResend ? <button className="btn btn-secondary btn-sm" type="button" onClick={resendConfirmation} disabled={resendLoading}>{resendLoading ? "Reenviando…" : "Reenviar e-mail de confirmação"}</button> : null}
            <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Carregando…" : mode === "login" ? "Entrar na minha vila" : "Criar minha conta"}</button>
          </form>
          <p className="form-note">Seu XP é simbólico e representa apenas seu progresso no jogo.</p>
        </div>
      </main>
    </div>
  );
}
