"use client";

import { IconPrint } from "@/components/icons";
import { Button } from "@/components/ui/button";

export function PrintButton({
  label = "Cetak invoice",
  variant = "primary",
}: {
  label?: string;
  variant?: "primary" | "secondary";
}) {
  return (
    <Button variant={variant} onClick={() => window.print()}>
      <IconPrint className="h-4 w-4" />
      {label}
    </Button>
  );
}
