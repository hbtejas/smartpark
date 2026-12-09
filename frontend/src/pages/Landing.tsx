import { Link } from "react-router-dom";
import {
  ShieldCheck,
  SquareParking,
  CarFront,
  Timer,
  ReceiptText,
  BarChart3,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/auth";

const features = [
  {
    n: "01",
    icon: ShieldCheck,
    title: "Role-based access",
    body: "Admin and staff accounts, bcrypt hashing, and short-lived JWT sessions in HttpOnly cookies. Permissions are enforced by the API, not just the UI.",
  },
  {
    n: "02",
    icon: SquareParking,
    title: "Visual slot grid",
    body: "Every bay by floor and status — available, occupied, reserved, maintenance — with a detail view and admin-only edits.",
  },
  {
    n: "03",
    icon: CarFront,
    title: "Atomic check-in",
    body: "Slot allocation and session creation run in one transaction, guarded by conditional updates and partial unique indexes.",
  },
  {
    n: "04",
    icon: Timer,
    title: "Server-timed billing",
    body: "Grace periods, rounding, minimums and daily caps applied with decimal-safe arithmetic. No floating-point fees.",
  },
  {
    n: "05",
    icon: ReceiptText,
    title: "Payments & receipts",
    body: "Record cash, UPI, card or other payments, print entry tickets and exit receipts, export history to CSV.",
  },
  {
    n: "06",
    icon: BarChart3,
    title: "Operational insight",
    body: "Revenue, occupancy and vehicle activity, aggregated from PostgreSQL and refreshed automatically.",
  },
];

const steps = [
  { k: "01", title: "Check in", body: "Enter the registration and type. SmartPark allocates a compatible bay atomically and prints a ticket." },
  { k: "02", title: "Track", body: "Dashboards and the slot grid keep themselves current while the vehicle is parked." },
  { k: "03", title: "Check out", body: "Duration and fee are computed server-side; payment is recorded and the bay is released in one transaction." },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-ink text-chalk">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime">
              <ShieldCheck className="h-5 w-5 text-black" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">SmartPark</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
            <a href="#product" className="transition hover:text-chalk">Product</a>
            <a href="#how" className="transition hover:text-chalk">How it works</a>
            <a href="#stack" className="transition hover:text-chalk">Engineering</a>
          </nav>
          <Link
            to={user ? "/dashboard" : "/login"}
            className="rounded-full bg-lime px-5 py-2 text-sm font-semibold text-black transition hover:bg-lime/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            {user ? "Open dashboard" : "Sign in"}
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(215,255,62,0.10),transparent_55%)]" />
        <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 md:grid-cols-[1.05fr_0.95fr] md:items-center md:px-6 md:pb-28 md:pt-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-lime" />
              Smart parking operations · Portfolio build
            </p>
            <h1 className="mt-7 font-display text-5xl font-semibold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              Parking,
              <br />
              elevated<span className="text-lime">.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted">
              One control room for the whole lot. Allocate bays atomically, bill with server timestamps,
              record payments and watch occupancy move — on a clean, fast operations console.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                to={user ? "/dashboard" : "/login"}
                className="group inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 text-sm font-semibold text-black transition hover:bg-lime/85"
              >
                {user ? "Go to dashboard" : "Open the dashboard"}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#product"
                className="inline-flex items-center gap-2 rounded-full border border-line px-6 py-3 text-sm font-medium text-chalk transition hover:bg-white/5"
              >
                See the product
                <ArrowUpRight className="h-4 w-4 text-muted" />
              </a>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-6">
              {[
                ["40", "Bays seeded"],
                ["4", "Vehicle types"],
                ["0", "Float rounding"],
              ].map(([k, v]) => (
                <div key={v}>
                  <dt className="font-display text-3xl font-semibold text-chalk">{k}</dt>
                  <dd className="mt-1 text-xs uppercase tracking-[0.12em] text-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative animate-fade-up [animation-delay:120ms]">
            <div className="rounded-[2rem] border border-line bg-surface p-5 shadow-lift">
              <div className="flex items-center justify-between text-xs text-muted">
                <span className="uppercase tracking-[0.14em]">Floor G · Live grid</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-2.5 py-1 text-lime">
                  <span className="h-1.5 w-1.5 rounded-full bg-lime" /> auto-refresh
                </span>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {["G01", "G02", "G03", "G04", "G05", "G06", "G07", "G08", "G09", "G10", "G11", "G12"].map((n, i) => {
                  const state = i % 5 === 0 ? "occupied" : i % 7 === 0 ? "reserved" : "free";
                  return (
                    <div
                      key={n}
                      className={`rounded-xl border px-2 py-3 text-center ${
                        state === "occupied"
                          ? "border-red-500/25 bg-red-500/10"
                          : state === "reserved"
                          ? "border-amber-400/25 bg-amber-400/10"
                          : "border-lime/25 bg-lime/10"
                      }`}
                    >
                      <div className="font-display text-sm font-semibold">{n}</div>
                      <div className="mt-1 text-[9px] uppercase tracking-[0.12em] text-muted">{state}</div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  ["37", "Available"],
                  ["₹2,790", "30-day revenue"],
                  ["22", "Tests green"],
                ].map(([k, v]) => (
                  <div key={v} className="rounded-2xl border border-line bg-ink/60 p-3">
                    <div className="font-display text-lg font-semibold text-chalk">{k}</div>
                    <div className="mt-0.5 text-[10px] uppercase tracking-[0.1em] text-muted">{v}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -right-3 -top-3 hidden rounded-full border border-lime/30 bg-lime px-4 py-1.5 text-xs font-semibold text-black md:block">
              Decimal-safe billing
            </div>
          </div>
        </div>
      </section>

      <div className="border-y border-line bg-surface/40">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs uppercase tracking-[0.16em] text-muted md:px-6">
          <span>React · TypeScript</span>
          <span>Express · Prisma</span>
          <span>PostgreSQL · Neon</span>
          <span>Vitest · Supertest</span>
          <span>Vercel · Serverless</span>
        </div>
      </div>

      <section id="product" className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-24">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.18em] text-lime">The product</p>
          <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Built like software, not a spreadsheet.
          </h2>
          <p className="mt-4 text-muted">
            Every screen is backed by real API calls, transactional rules and a normalised PostgreSQL schema.
          </p>
        </div>
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.n}
              className="group rounded-[1.75rem] border border-line bg-surface p-6 transition duration-300 hover:-translate-y-0.5 hover:border-lime/30 hover:bg-elevated"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-line bg-ink text-lime">
                  <f.icon className="h-5 w-5" />
                </span>
                <span className="font-display text-xs text-muted">{f.n}</span>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="border-y border-line bg-surface/30">
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-24">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-lime">Flow</p>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight md:text-4xl">Three moves. Done.</h2>
            </div>
            <p className="max-w-sm text-sm text-muted">
              Check-in, parking, check-out. Each step is one screen and one transaction.
            </p>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-[1.75rem] border border-line bg-line md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.k} className="bg-ink p-8">
                <span className="font-display text-5xl font-semibold text-lime/25">{s.k}</span>
                <h3 className="mt-6 font-display text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="stack" className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-24">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-lime">Engineering</p>
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Correct under load, by design.
            </h2>
            <ul className="mt-7 space-y-4">
              {[
                "Express API with controllers, Zod validation and centralized error handling",
                "Prisma schema with UUID keys, enums, indexes, and money as PostgreSQL decimals",
                "Partial unique indexes prevent two active sessions per vehicle or per slot",
                "Entry, exit, payment and slot release run inside database transactions",
                "A concurrency test fires six simultaneous check-ins at one bay and expects one winner",
              ].map((item) => (
                <li key={item} className="flex gap-3 text-sm text-muted">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              to={user ? "/dashboard" : "/login"}
              className="mt-9 inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 text-sm font-semibold text-black transition hover:bg-lime/85"
            >
              {user ? "Open dashboard" : "Try the live build"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-[1.75rem] border border-line bg-surface p-6">
            <div className="grid grid-cols-2 gap-3">
              {[
                ["Frontend", "Vercel"],
                ["API", "Vercel Functions"],
                ["Database", "Neon Postgres"],
                ["Docs", "OpenAPI / Swagger"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl border border-line bg-ink/60 p-4">
                  <div className="text-[10px] uppercase tracking-[0.14em] text-muted">{k}</div>
                  <div className="mt-1 font-display text-sm font-semibold text-chalk">{v}</div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              Payments are recorded manually — no online payment gateway is integrated or claimed.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-lime">
              <ShieldCheck className="h-4 w-4 text-black" />
            </span>
            <span>SmartPark · Smart Parking Lot Management System</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="transition hover:text-chalk">Sign in</Link>
            <span>Portfolio project</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
