import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../context/auth";

export default function NotFound() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ink px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime">
        <ShieldCheck className="h-6 w-6 text-black" />
      </span>
      <p className="font-display text-6xl font-semibold text-chalk">404</p>
      <h1 className="font-display text-xl font-medium text-chalk">Page not found</h1>
      <p className="max-w-sm text-sm text-muted">The page you are looking for does not exist or was moved.</p>
      <div className="mt-2 flex gap-2">
        <Link
          to={user ? "/dashboard" : "/"}
          className="rounded-xl bg-lime px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-lime/85"
        >
          {user ? "Back to dashboard" : "Back to home"}
        </Link>
        {!user && (
          <Link
            to="/login"
            className="rounded-xl border border-line px-5 py-2.5 text-sm font-medium text-chalk transition hover:bg-white/5"
          >
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
}
