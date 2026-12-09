import { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export const Table = ({ className, ...props }: HTMLAttributes<HTMLTableElement>) => (
  <div className="overflow-x-auto">
    <table className={cn("w-full text-sm", className)} {...props} />
  </div>
);
export const THead = (props: HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className="border-b border-line bg-white/[0.02]" {...props} />
);
export const TBody = (props: HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className="divide-y divide-line/70" {...props} />
);
export const TR = ({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={cn("transition-colors hover:bg-white/[0.03]", className)} {...props} />
);
export const TH = ({ className, ...props }: HTMLAttributes<HTMLTableCellElement>) => (
  <th
    className={cn("px-5 py-3 text-left text-[11px] font-medium uppercase tracking-[0.12em] text-muted", className)}
    {...props}
  />
);
export const TD = ({ className, ...props }: HTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn("px-5 py-3.5 text-chalk/85", className)} {...props} />
);
