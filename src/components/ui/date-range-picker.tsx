"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import {
  addMonths,
  completeRange,
  monthGrid,
  pickDay,
  type PendingRange,
} from "@/lib/calendar";
import { cn } from "@/lib/cn";
import { formatDate, formatDayRange, formatMonth } from "@/lib/format";
import type { DayRange } from "@/lib/orders";
import { Button } from "./button";
import { Dialog } from "./dialog";

const weekdays = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

interface DateRangePickerProps {
  value: DayRange;
  /** Tanggal terakhir yang bisa dipilih. */
  max: string;
  onChange: (range: DayRange) => void;
}

export function DateRangePicker({ value, max, onChange }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        aria-label={`Ubah tanggal, sekarang ${formatDayRange(value)}`}
        onClick={() => setIsOpen(true)}
      >
        <CalendarDays aria-hidden className="size-4.5 text-brand" />
        {formatDayRange(value)}
      </Button>
      {isOpen && (
        <CalendarDialog
          value={value}
          max={max}
          onClose={() => setIsOpen(false)}
          onApply={(range) => {
            onChange(range);
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
}

function CalendarDialog({
  value,
  max,
  onClose,
  onApply,
}: {
  value: DayRange;
  max: string;
  onClose: () => void;
  onApply: (range: DayRange) => void;
}) {
  const [pending, setPending] = useState<PendingRange>(value);
  const [month, setMonth] = useState(value.to.slice(0, 7));
  const { from, to } = completeRange(pending);

  return (
    <Dialog
      open
      onClose={onClose}
      title="Pilih tanggal"
      footer={
        <>
          <p aria-live="polite" className="mr-auto self-center">
            <span className="block font-semibold">
              {formatDayRange({ from, to })}
            </span>
            {pending.to === null && (
              <span className="block text-sm text-muted">
                Ketuk tanggal akhir, atau terapkan satu hari ini
              </span>
            )}
          </p>
          <Button onClick={() => onApply({ from, to })}>Terapkan</Button>
        </>
      }
    >
      <div className="mb-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Bulan sebelumnya"
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <ChevronLeft aria-hidden className="size-5" />
        </Button>
        <p aria-live="polite" className="font-bold">
          {formatMonth(month)}
        </p>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Bulan berikutnya"
          disabled={month >= max.slice(0, 7)}
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <ChevronRight aria-hidden className="size-5" />
        </Button>
      </div>
      <div
        aria-hidden
        className="grid grid-cols-7 pb-1 text-center text-sm text-muted"
      >
        {weekdays.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {monthGrid(month).map((day, index) => {
          if (!day) return <span key={`kosong-${index}`} />;
          const isEdge = day === from || day === to;
          const isInside = day > from && day < to;
          return (
            // Latar pita menyambungkan tanggal awal dan akhir.
            <div
              key={day}
              className={cn(
                (isInside || (isEdge && from !== to)) && "bg-brand-soft",
                day === from && "rounded-l-control",
                day === to && "rounded-r-control",
              )}
            >
              <button
                type="button"
                disabled={day > max}
                aria-pressed={isEdge || isInside}
                aria-label={formatDate(day)}
                onClick={() => setPending(pickDay(pending, day))}
                className={cn(
                  "h-11 w-full rounded-control font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:font-normal disabled:text-line-strong",
                  isEdge
                    ? "bg-brand text-white"
                    : "not-disabled:hover:bg-brand-soft",
                )}
              >
                {Number(day.slice(-2))}
              </button>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}
