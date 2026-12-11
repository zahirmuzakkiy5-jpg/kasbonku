"use client";

import { useId } from "react";
import { cn, formatNumber, parseRupiahInput } from "@/lib/format";

export function CurrencyInput({
  value,
  onChange,
  disabled,
  className,
  placeholder = "0",
  id,
  name,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  id?: string;
  name?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-semibold text-stone-400">
        Rp
      </span>
      <input
        id={inputId}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value > 0 ? formatNumber(value) : ""}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        onChange={(event) => onChange(parseRupiahInput(event.target.value))}
        className="field-input pl-9 text-right tabular-nums"
      />
    </div>
  );
}
