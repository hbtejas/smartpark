import { ReactNode, useRef } from "react";

/** Renders a receipt and triggers the browser print dialog for just the receipt area. */
export function PrintableReceipt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  const print = () => {
    const node = ref.current;
    if (!node) return;
    const w = window.open("", "_blank", "width=380,height=640");
    if (!w) return;
    w.document.write(`<html><head><title>SmartPark Receipt</title>
      <style>
        body{font-family:Inter,system-ui,sans-serif;padding:16px;color:#0f172a}
        h1,h2{margin:0 0 8px}
        .muted{color:#64748b}
        table{width:100%;border-collapse:collapse;margin-top:8px}
        td{padding:4px 0;font-size:13px}
        td:last-child{text-align:right;font-weight:600}
        hr{border:none;border-top:1px dashed #cbd5e1;margin:12px 0}
        .total{font-size:18px}
      </style></head><body>${node.innerHTML}</body></html>`);
    w.document.close();
    w.focus();
    w.print();
    w.close();
  };

  return (
    <div>
      <div ref={ref}>{children}</div>
      <button
        onClick={print}
        className="mt-4 w-full rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-chalk/80 hover:bg-surface/[0.03]"
      >
        Print receipt
      </button>
    </div>
  );
}
