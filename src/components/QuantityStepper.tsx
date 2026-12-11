import { Minus, Plus } from "lucide-react";
import { QTY_MAX, QTY_MIN, QTY_STEP } from "../context/CartContext";
import { formatKg } from "../utils/format";

interface Props {
  value: number;
  onChange: (next: number) => void;
  label: string;
}

export default function QuantityStepper({ value, onChange, label }: Props) {
  return (
    <div className="inline-flex items-center rounded-full border border-line" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - QTY_STEP)}
        disabled={value <= QTY_MIN}
        className="grid h-10 w-10 place-items-center rounded-full text-ocean-700 disabled:opacity-40"
        aria-label="Decrease by 0.5 kg"
      >
        <Minus size={18} aria-hidden />
      </button>
      <span className="min-w-16 text-center text-sm font-bold" aria-live="polite">{formatKg(value)}</span>
      <button
        type="button"
        onClick={() => onChange(value + QTY_STEP)}
        disabled={value >= QTY_MAX}
        className="grid h-10 w-10 place-items-center rounded-full text-ocean-700 disabled:opacity-40"
        aria-label="Increase by 0.5 kg"
      >
        <Plus size={18} aria-hidden />
      </button>
    </div>
  );
}
