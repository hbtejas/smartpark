import { cn } from "./utils";

export const statusVariant = (status: string): "success" | "danger" | "warning" | "muted" | "default" => {
  switch (status) {
    case "AVAILABLE":
    case "PAID":
    case "COMPLETED":
      return "success";
    case "OCCUPIED":
    case "ACTIVE":
      return "danger";
    case "RESERVED":
    case "PENDING":
      return "warning";
    case "MAINTENANCE":
    case "REFUNDED":
    case "FAILED":
      return "muted";
    default:
      return "default";
  }
};

export const statusDot = (status: string): string =>
  cn(
    "h-2.5 w-2.5 rounded-full",
    status === "AVAILABLE" && "bg-lime shadow-[0_0_10px_rgba(215,255,62,0.8)]",
    status === "OCCUPIED" && "bg-red-400 shadow-[0_0_10px_rgba(248,113,113,0.6)]",
    status === "RESERVED" && "bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.6)]",
    status === "MAINTENANCE" && "bg-slate-500"
  );

/** Chart palette tuned for the dark surface. */
export const chartColors = {
  primary: "#D7FF3E",
  secondary: "#F5F5F2",
  muted: "#6B6B73",
  warning: "#FBBF24",
  danger: "#F87171",
  grid: "#26262B",
  tooltipBg: "#17171A",
};
