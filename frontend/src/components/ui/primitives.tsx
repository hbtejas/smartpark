import { cn } from "../../lib/utils";
import { HTMLAttributes, forwardRef } from "react";
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";

type Variant = "default" | "success" | "warning" | "danger" | "muted" | "outline" | "lime";

const variants: Record<Variant, string> = {
  default: "bg-white/5 text-chalk ring-line",
  success: "bg-lime/10 text-lime ring-lime/30",
  warning: "bg-amber-400/10 text-amber-300 ring-amber-400/30",
  danger: "bg-red-500/10 text-red-300 ring-red-500/30",
  muted: "bg-white/5 text-muted ring-line",
  outline: "bg-transparent text-muted ring-line",
  lime: "bg-lime text-black ring-lime",
};

export const Badge = ({ className, variant = "default", ...props }: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) => (
  <span
    className={cn(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
      variants[variant],
      className
    )}
    {...props}
  />
);

export const Button = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" | "lg" }
>(({ className, variant = "primary", size = "md", ...props }, ref) => (
  <button
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:cursor-not-allowed disabled:opacity-40",
      size === "sm" && "px-3 py-1.5 text-sm",
      size === "md" && "px-4 py-2.5 text-sm",
      size === "lg" && "px-6 py-3 text-base",
      variant === "primary" && "bg-lime text-black hover:bg-lime/85",
      variant === "secondary" && "border border-line bg-transparent text-chalk hover:bg-white/5",
      variant === "ghost" && "text-muted hover:bg-white/5 hover:text-chalk",
      variant === "danger" && "bg-red-500/90 text-white hover:bg-red-500",
      className
    )}
    {...props}
  />
));
Button.displayName = "Button";

const fieldClasses =
  "w-full rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-sm text-chalk placeholder:text-muted/70 transition focus:border-lime/70 focus:outline-none focus:ring-1 focus:ring-lime/60 disabled:opacity-50";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(fieldClasses, className)} {...props} />
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => <textarea ref={ref} className={cn(fieldClasses, "min-h-24", className)} {...props} />
);
Textarea.displayName = "Textarea";

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select ref={ref} className={cn(fieldClasses, "appearance-none pr-9", className)} {...props}>
      {children}
    </select>
  )
);
Select.displayName = "Select";

export const Label = ({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) => (
  <label className={cn("mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted", className)} {...props} />
);

export const Skeleton = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "animate-pulse rounded-xl border border-line/60 bg-gradient-to-r from-elevated via-surface to-elevated",
      className
    )}
  />
);

export const EmptyState = ({ title, description, icon: Icon = Inbox }: { title: string; description?: string; icon?: React.ComponentType<{ className?: string }> }) => (
  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface/60 p-12 text-center">
    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-ink text-muted">
      <Icon className="h-5 w-5" />
    </span>
    <p className="font-display text-base font-medium text-chalk">{title}</p>
    {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
  </div>
);

export const ErrorState = ({
  message,
  title = "Something didn't load",
  onRetry,
}: {
  message: string;
  title?: string;
  onRetry?: () => void;
}) => (
  <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-2.5">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
      <div>
        <p className="font-medium text-red-100">{title}</p>
        <p className="mt-0.5 text-red-200/90">{message}</p>
      </div>
    </div>
    {onRetry && (
      <Button size="sm" variant="secondary" onClick={onRetry} className="border-red-500/30 text-red-100 hover:bg-red-500/10">
        <RefreshCw className="h-3.5 w-3.5" /> Retry
      </Button>
    )}
  </div>
);

export const Spinner = ({ className }: { className?: string }) => (
  <span
    role="status"
    aria-label="Loading"
    className={cn(
      "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
      className
    )}
  />
);

export const PageHeader = ({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-chalk md:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);
