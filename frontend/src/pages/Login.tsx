import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ShieldCheck, Eye, EyeOff, Loader2, ArrowLeft, AlertTriangle } from "lucide-react";
import { useAuth } from "../context/auth";
import { apiErrorMessage } from "../lib/axios";
import { Button, Input, Label } from "../components/ui/primitives";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});
type Form = z.infer<typeof schema>;

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  if (user) return <Navigate to="/dashboard" replace />;

  const onSubmit = async (data: Form) => {
    setSubmitting(true);
    setFormError(null);
    try {
      await login(data.email, data.password);
      navigate("/dashboard", { replace: true });
    } catch (err) {

      setFormError(apiErrorMessage(err, "Unable to sign in"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-ink text-chalk lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line p-12 lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(215,255,62,0.10),transparent_55%)]" />
        <Link to="/" className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime">
            <ShieldCheck className="h-5 w-5 text-black" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">SmartPark</span>
        </Link>

        <div className="relative">
          <p className="text-xs uppercase tracking-[0.18em] text-lime">Operations console</p>
          <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.02] tracking-tight">
            The lot,
            <br />
            in one place<span className="text-lime">.</span>
          </h1>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
            Allocate bays, check vehicles in and out, record payments and watch occupancy — backed by
            transactional PostgreSQL rules.
          </p>
          <div className="mt-10 grid max-w-sm grid-cols-3 gap-4">
            {[
              ["40", "Bays"],
              ["4", "Types"],
              ["22", "Tests"],
            ].map(([k, v]) => (
              <div key={v} className="rounded-2xl border border-line bg-surface p-4">
                <div className="font-display text-2xl font-semibold">{k}</div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted">{v}</div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-muted/70">© {new Date().getFullYear()} SmartPark · Portfolio project</p>
      </aside>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-chalk"
          >
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>

          <div className="lg:hidden mb-8 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime">
              <ShieldCheck className="h-5 w-5 text-black" />
            </span>
            <span className="font-display text-xl font-semibold">SmartPark</span>
          </div>

          <h2 className="font-display text-3xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-2 text-sm text-muted">Use your staff or administrator account.</p>

          {formError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form className="mt-6 space-y-5" onSubmit={(e) => { handleSubmit(onSubmit)(e).catch(() => undefined); }} noValidate>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@smartpark.com"
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              {errors.email && <p className="mt-1.5 text-xs text-red-300">{errors.email.message}</p>}
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pr-11"
                  aria-invalid={!!errors.password}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted transition hover:bg-white/5 hover:text-chalk"
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs text-red-300">{errors.password.message}</p>}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-8 rounded-2xl border border-line bg-surface p-4 text-xs text-muted">
            <p className="font-medium uppercase tracking-[0.12em] text-chalk/80">Demo accounts</p>
            <p className="mt-2">Admin · admin@smartpark.com / Password123!</p>
            <p className="mt-1">Staff · staff@smartpark.com / Password123!</p>
            <p className="mt-3 text-muted/70">Password reset is admin-assisted from User Management.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
