import { cn, isOverdue, statusLabel } from "@/lib/format";
import type { TransactionStatus } from "@/lib/types";

const statusStyles: Record<TransactionStatus, string> = {
  belum_lunas: "bg-amber-50 text-amber-800 ring-amber-200",
  sebagian: "bg-sky-50 text-sky-800 ring-sky-200",
  lunas: "bg-emerald-50 text-emerald-800 ring-emerald-200",
};

export function StatusBadge({
  status,
  dueDate,
  className,
}: {
  status: TransactionStatus;
  dueDate?: string | null;
  className?: string;
}) {
  const overdue = dueDate ? isOverdue(dueDate, status) : false;
  if (overdue) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
          "bg-red-50 text-red-700 ring-red-200",
          className,
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" aria-hidden="true" />
        Jatuh tempo
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
        statusStyles[status],
        className,
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "lunas"
            ? "bg-emerald-500"
            : status === "sebagian"
              ? "bg-sky-500"
              : "bg-amber-500",
        )}
        aria-hidden="true"
      />
      {statusLabel(status)}
    </span>
  );
}

export function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-700 ring-1 ring-inset ring-stone-200",
        className,
      )}
    >
      {children}
    </span>
  );
}
