import Link from "next/link";
import { IconChevronLeft, IconChevronRight } from "@/components/icons";
import { cn } from "@/lib/format";

function buildHref(pathname: string, params: Record<string, string | undefined>, page: number) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && key !== "page") search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function Pagination({
  pathname,
  params,
  page,
  pageSize,
  total,
}: {
  pathname: string;
  params: Record<string, string | undefined>;
  page: number;
  pageSize: number;
  total: number;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-col items-center justify-between gap-3 border-t border-stone-100 px-4 py-3 sm:flex-row sm:px-5"
    >
      <p className="text-xs text-stone-500">
        Menampilkan <span className="font-semibold text-stone-700">{from}</span>–
        <span className="font-semibold text-stone-700">{to}</span> dari{" "}
        <span className="font-semibold text-stone-700">{total}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <Link
          href={buildHref(pathname, params, page - 1)}
          aria-disabled={page <= 1}
          tabIndex={page <= 1 ? -1 : undefined}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-stone-700",
            page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-stone-50",
          )}
        >
          <IconChevronLeft className="h-3.5 w-3.5" />
          Sebelumnya
        </Link>
        <span className="px-1 text-xs text-stone-500">
          {page} / {totalPages}
        </span>
        <Link
          href={buildHref(pathname, params, page + 1)}
          aria-disabled={page >= totalPages}
          tabIndex={page >= totalPages ? -1 : undefined}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-stone-700",
            page >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-stone-50",
          )}
        >
          Berikutnya
          <IconChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </nav>
  );
}
