"use client";

import { Minus, Plus } from "lucide-react";

type Props = {
  quantity: number;
  onChange: (quantity: number) => void;
  disabled?: boolean;
};

export default function QuantityControl({ quantity, onChange, disabled = false }: Props) {
  return (
    <div className="inline-flex h-11 items-center gap-1 rounded-lg border border-secondary/10 bg-white p-1" aria-label="পণ্যের পরিমাণ">
      <button
        type="button"
        aria-label="পরিমাণ কমান"
        disabled={disabled || quantity <= 1}
        onClick={() => onChange(Math.max(1, quantity - 1))}
        className="flex size-9 cursor-pointer items-center justify-center rounded-md bg-slate-50 text-secondary transition hover:bg-primary/10 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="size-4" />
      </button>
      <output aria-live="polite" className="min-w-10 text-center text-sm font-semibold text-secondary">
        {quantity.toLocaleString("bn-BD")}
      </output>
      <button
        type="button"
        aria-label="পরিমাণ বাড়ান"
        disabled={disabled || quantity >= 99}
        onClick={() => onChange(Math.min(99, quantity + 1))}
        className="flex size-9 cursor-pointer items-center justify-center rounded-md bg-slate-50 text-secondary transition hover:bg-primary/10 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
