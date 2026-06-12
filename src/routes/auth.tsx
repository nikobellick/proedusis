import { useState, type FormEvent } from "react";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { GraduationCap, LockKeyhole, Mail } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

const authSearchSchema = z.object({ redirect: z.string().optional().catch(undefined) });
const emailSchema = z.string().trim().email("Digite um e-mail válido.").max(255);
const passwordSchema = z.string().min(8, "A senha deve ter pelo menos 8 caracteres.").max(72);

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: authSearchSchema,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/" });
  },
  head: () => ({ meta: [{ title: "Entrar ou criar conta · EduMaster Pro" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  const destination = search.redirect?.startsWith("/") ? search.redirect : "/";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsError(false);
    setNeedsConfirmation(false);
    const validEmail = emailSchema.safeParse(email);
    const validPassword = passwordSchema.safeParse(password);
    if (!validEmail.success || !validPassword.success) {
      setIsError(true);
      setMessage(
        validEmail.error?.issues[0]?.message ??
          validPassword.error?.issues[0]?.message ??
          "Revise os dados.",
      );
      return;
    }

    setLoading(true);
    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({
            email: validEmail.data,
            password: validPassword.data,
          })
        : await supabase.auth.signUp({
            email: validEmail.data,
            password: validPassword.data,
            options: { emailRedirectTo: window.location.origin },
          });
    setLoading(false);

    if (result.error) {
      setIsError(true);
      if (result.error.code === "email_not_confirmed") {
        setNeedsConfirmation(true);
        setMessage("Seu cadastro foi encontrado, mas o e-mail ainda não foi confirmado.");
      } else {
        setMessage(mode === "login" ? "E-mail ou senha incorretos." : result.error.message);
      }
      return;
    }
    if (mode === "signup" && !result.data.session) {
      setNeedsConfirmation(true);
      setMessage("Conta criada! Confirme seu e-mail para entrar.");
      return;
    }
    await navigate({ to: destination });
  }

  async function handleResendConfirmation() {
    const validEmail = emailSchema.safeParse(email);
    if (!validEmail.success) {
      setIsError(true);
      setMessage(validEmail.error.issues[0]?.message ?? "Digite um e-mail válido.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: validEmail.data,
      options: { emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    setIsError(Boolean(error));
    setMessage(
      error
        ? "Não foi possível reenviar agora. Aguarde alguns instantes e tente novamente."
        : "E-mail de confirmação reenviado. Verifique também a caixa de spam.",
    );
  }

  async function handleGoogle() {
    setLoading(true);
    setMessage("");
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}${destination}`,
    });
    if (result.error) {
      setLoading(false);
      setIsError(true);
      setMessage("Não foi possível continuar com o Google.");
    } else if (!result.redirected) {
      await navigate({ to: destination });
    }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-10">
      <div className="absolute left-[8%] top-[12%] h-52 w-52 rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute bottom-[8%] right-[6%] h-64 w-64 rounded-full bg-info/15 blur-3xl" />
      <section className="glass-strong relative z-10 w-full max-w-md rounded-3xl p-6 shadow-2xl sm:p-8">
        <div className="mb-7 text-center">
          <div className="glow-primary mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-info">
            <GraduationCap className="h-7 w-7 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gradient">EduMaster Pro</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "login" ? "Acesse seu espaço de gestão" : "Crie sua conta para começar"}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-xl bg-muted/60 p-1">
          <Button
            type="button"
            variant={mode === "login" ? "default" : "ghost"}
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
          >
            Entrar
          </Button>
          <Button
            type="button"
            variant={mode === "signup" ? "default" : "ghost"}
            onClick={() => {
              setMode("signup");
              setMessage("");
            }}
          >
            Cadastrar
          </Button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block space-y-2 text-sm font-medium">
            <span>E-mail</span>
            <span className="relative block">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-11 rounded-xl pl-10"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
                required
                maxLength={255}
              />
            </span>
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span>Senha</span>
            <span className="relative block">
              <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-11 rounded-xl pl-10"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo de 8 caracteres"
                required
                minLength={8}
                maxLength={72}
              />
            </span>
          </label>
          {message && (
            <div
              role="status"
              className={`rounded-xl border px-3 py-2 text-xs ${isError ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-success/30 bg-success/10 text-success"}`}
            >
              <p>{message}</p>
              {needsConfirmation && (
                <Button
                  type="button"
                  variant="link"
                  className="mt-1 h-auto p-0 text-xs text-current underline"
                  disabled={loading}
                  onClick={handleResendConfirmation}
                >
                  Reenviar e-mail de confirmação
                </Button>
              )}
            </div>
          )}
          <Button className="glow-primary h-11 w-full rounded-xl" type="submit" disabled={loading}>
            {loading ? "Aguarde..." : mode === "login" ? "Entrar na conta" : "Criar minha conta"}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          ou
          <span className="h-px flex-1 bg-border" />
        </div>
        <Button
          className="h-11 w-full rounded-xl"
          type="button"
          variant="outline"
          onClick={handleGoogle}
          disabled={loading}
        >
          Continuar com Google
        </Button>
      </section>
    </main>
  );
}
