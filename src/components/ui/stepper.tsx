import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "./button";

interface StepperProps {
  /** Nama yang dihitung, dibacakan oleh pembaca layar. */
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
  /** Pada angka 1, tombol kurang berubah menjadi hapus. */
  removable?: boolean;
}

export function Stepper({
  label,
  value,
  max,
  onChange,
  removable = false,
}: StepperProps) {
  const willRemove = removable && value === 1;
  return (
    <div className="flex items-center">
      <Button
        variant="ghost"
        size="icon"
        disabled={!removable && value <= 1}
        aria-label={willRemove ? `Hapus ${label}` : `Kurangi ${label}`}
        onClick={() => onChange(value - 1)}
      >
        {willRemove ? (
          <Trash2 aria-hidden className="size-4.5" />
        ) : (
          <Minus aria-hidden className="size-4.5" />
        )}
      </Button>
      <span
        aria-live="polite"
        className="w-7 text-center font-bold tabular-nums"
      >
        {value}
      </span>
      <Button
        variant="ghost"
        size="icon"
        disabled={value >= max}
        aria-label={`Tambah ${label}`}
        onClick={() => onChange(value + 1)}
      >
        <Plus aria-hidden className="size-4.5" />
      </Button>
    </div>
  );
}
