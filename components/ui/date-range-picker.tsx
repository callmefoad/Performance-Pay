import type { DateRangeValue } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DateRangePickerProps = {
  value: DateRangeValue;
  onChange: (range: DateRangeValue) => void;
  presets?: Array<{
    label: string;
    value: DateRangeValue;
  }>;
};

export function DateRangePicker({ value, onChange, presets = [] }: DateRangePickerProps) {
  return (
    <div className="rounded-[18px] border border-[var(--line)] bg-white/80 p-3 shadow-[0_10px_30px_rgba(27,38,33,0.04)] sm:rounded-[24px] sm:p-4">
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-[1fr_1fr_auto]">
        <label className="space-y-1.5 text-[13px] font-medium text-slate-700 sm:space-y-2 sm:text-sm">
          <span>From</span>
          <input
            type="date"
            value={value.from}
            onChange={(event) => onChange({ ...value, from: event.target.value })}
            className="h-10 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-[15px] text-slate-900 outline-none transition focus:border-[var(--accent)] sm:h-11 sm:rounded-2xl sm:px-4"
          />
        </label>
        <label className="space-y-1.5 text-[13px] font-medium text-slate-700 sm:space-y-2 sm:text-sm">
          <span>To</span>
          <input
            type="date"
            value={value.to}
            onChange={(event) => onChange({ ...value, to: event.target.value })}
            className="h-10 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-[15px] text-slate-900 outline-none transition focus:border-[var(--accent)] sm:h-11 sm:rounded-2xl sm:px-4"
          />
        </label>
        <div className="hidden items-end md:flex">
          <div className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-3 text-sm text-slate-500">
            Payroll-ready range
          </div>
        </div>
      </div>
      {presets.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-4 sm:flex sm:flex-wrap">
          {presets.map((preset, index) => (
            <Button
              key={preset.label}
              variant={preset.value.from === value.from && preset.value.to === value.to ? "primary" : "secondary"}
              size="sm"
              className={cn(
                "w-full sm:w-auto",
                presets.length % 2 === 1 && index === presets.length - 1 ? "col-span-2" : "",
              )}
              onClick={() => onChange(preset.value)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
