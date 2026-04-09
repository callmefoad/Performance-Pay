"use client";

import { startTransition, useEffect, useState } from "react";
import { getPreviousWeekRange } from "@/lib/calculations";
import { defaultWeekRange } from "@/lib/mock-data";
import type { DateRangeValue, PayrollPreview } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { SectionHeader } from "@/components/ui/section-header";

export function PayrollExportView() {
  const [range, setRange] = useState<DateRangeValue>(defaultWeekRange);
  const [exportFormat, setExportFormat] = useState("Standard Payroll CSV");
  const [preview, setPreview] = useState<PayrollPreview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const rows = preview?.rows ?? [];
  const totalBonus = preview?.summary.totalBonus ?? 0;

  useEffect(() => {
    const controller = new AbortController();

    startTransition(() => {
      setIsLoading(true);
    });

    fetch(`/api/payroll/export?from=${range.from}&to=${range.to}&format=json`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Failed to load payroll preview.");
        }

        const payload = (await response.json()) as PayrollPreview;
        setPreview(payload);
      })
      .catch((error: unknown) => {
        if ((error as Error).name !== "AbortError") {
          console.error(error);
          setPreview(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [range.from, range.to]);

  const downloadCsv = async () => {
    setIsDownloading(true);

    try {
      const response = await fetch(`/api/payroll/export?from=${range.from}&to=${range.to}&format=csv`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Failed to generate payroll CSV.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const disposition = response.headers.get("Content-Disposition");
      const filename = disposition?.match(/filename="([^"]+)"/)?.[1] ?? `performance-pay-${range.from}-to-${range.to}.csv`;
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <SectionHeader
        eyebrow="Payroll Output"
        title="Payroll CSV Export"
        description="Run the pay calculation engine for the selected date range and export a payroll-ready CSV. The Hours or Amount column carries the finalized performance bonus."
        action={
          <Button
            className="w-full sm:w-auto"
            onClick={downloadCsv}
            disabled={rows.length === 0 || isDownloading || isLoading}
          >
            {isDownloading ? "Preparing CSV..." : "Download CSV"}
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <DateRangePicker
          value={range}
          onChange={setRange}
          presets={[
            { label: "Current Week", value: defaultWeekRange },
            { label: "Previous Week", value: getPreviousWeekRange(defaultWeekRange) },
          ]}
        />
        <Card>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Export Format</span>
            <select
              value={exportFormat}
              onChange={(event) => setExportFormat(event.target.value)}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            >
              <option>Standard Payroll CSV</option>
            </select>
          </label>
          <p className="mt-4 text-sm leading-6 text-slate-500">
            Current engine rules: sum completed-job bonus shares for each non-admin user in the selected window.
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        <Card>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">Rows</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            {isLoading ? "Loading" : rows.length}
          </p>
          <p className="mt-2 text-sm text-slate-500">Active non-admin crew members included in export.</p>
        </Card>
        <Card>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">Total Bonus</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--accent-strong)] sm:text-3xl">
            {isLoading ? "Loading" : formatCurrency(totalBonus)}
          </p>
          <p className="mt-2 text-sm text-slate-500">Distributed across all completed jobs in range.</p>
        </Card>
        <Card className="col-span-2 md:col-span-1">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">Format</p>
          <p className="mt-3 text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">{exportFormat}</p>
          <p className="mt-2 text-sm text-slate-500">Column order matches your requested payroll layout.</p>
        </Card>
      </div>

      <div className="grid gap-4 md:hidden">
        {isLoading ? (
          <Card>
            <p className="text-center text-sm text-slate-500">Loading payroll preview...</p>
          </Card>
        ) : null}
        {!isLoading
          ? rows.map((row, index) => (
          <Card key={`${row.Name}-${index}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-950">{row.Name}</h2>
                <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-400">Payroll export row</p>
              </div>
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-strong)]">
                {row["Hours or Amount"]}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Normal Hours</p>
                <p className="mt-2 font-semibold text-slate-950">{row["Normal Hours"]}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Hourly Pay</p>
                <p className="mt-2 font-semibold text-slate-950">{row["Hourly Pay"]}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">OT Hours</p>
                <p className="mt-2 font-semibold text-slate-950">{row["OT Hours"]}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">OT Pay</p>
                <p className="mt-2 font-semibold text-slate-950">{row["OT Pay"]}</p>
              </div>
            </div>
          </Card>
            ))
          : null}
        {!isLoading && rows.length === 0 ? (
          <Card>
            <p className="text-center text-sm text-slate-500">No payroll activity found in this date range.</p>
          </Card>
        ) : null}
      </div>

      <Card className="hidden p-0 md:block">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">CSV Preview</h2>
            <p className="mt-1 text-sm text-slate-500">Exact export columns shown below.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                {rows[0]
                  ? Object.keys(rows[0]).map((column) => (
                      <th key={column} className="px-5 py-3 font-medium">
                        {column}
                      </th>
                    ))
                  : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.Name}-${index}`} className="border-t border-[var(--line)] text-slate-700">
                  <td className="px-5 py-4 font-semibold text-slate-950">{row.Name}</td>
                  <td className="px-5 py-4">{row["EE Code"]}</td>
                  <td className="px-5 py-4">{row["Earning Code"]}</td>
                  <td className="px-5 py-4 font-semibold text-[var(--accent-strong)]">
                    {row["Hours or Amount"]}
                  </td>
                  <td className="px-5 py-4">{row["Normal Hours"]}</td>
                  <td className="px-5 py-4">{row["Hourly Pay"]}</td>
                  <td className="px-5 py-4">{row["OT Hours"]}</td>
                  <td className="px-5 py-4">{row["OT Pay"]}</td>
                </tr>
              ))}
              {!isLoading && rows.length === 0 ? (
                <tr className="border-t border-[var(--line)] text-slate-500">
                  <td colSpan={8} className="px-5 py-8 text-center">
                    No payroll activity found in this date range.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
