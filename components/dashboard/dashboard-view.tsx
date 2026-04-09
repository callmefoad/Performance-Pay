"use client";

import { useState } from "react";
import { getDashboardMetrics, getForemanRows, getPreviousWeekRange } from "@/lib/calculations";
import { defaultWeekRange, seedData } from "@/lib/mock-data";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { DashboardMetric, DateRangeValue, SeedData } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { SectionHeader } from "@/components/ui/section-header";

type DashboardViewProps = {
  data?: SeedData;
};

function renderMetricValue(metric: DashboardMetric) {
  if (metric.format === "currency") {
    return formatCurrency(metric.value);
  }

  if (metric.format === "percent") {
    return formatPercent(metric.value);
  }

  return formatNumber(metric.value);
}

export function DashboardView({ data = seedData }: DashboardViewProps) {
  const [range, setRange] = useState<DateRangeValue>(defaultWeekRange);
  const metrics = getDashboardMetrics(data, range);
  const foremanRows = getForemanRows(data, range);
  const dataRange = {
    from: data.jobs.map((job) => job.date).sort()[0] ?? defaultWeekRange.from,
    to: data.jobs.map((job) => job.date).sort().at(-1) ?? defaultWeekRange.to,
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <SectionHeader
        eyebrow="Operations Pulse"
        title="Dashboard"
        description="Track revenue, labor efficiency, and bonus generation by period."
      />

      <DateRangePicker
        value={range}
        onChange={setRange}
        presets={[
          { label: "Current Week", value: defaultWeekRange },
          { label: "Previous Week", value: getPreviousWeekRange(defaultWeekRange) },
          { label: "All Data", value: dataRange },
        ]}
      />

      <section className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        {metrics.map((metric, index) => (
          <Card
            key={metric.label}
            className={index === metrics.length - 1 && metrics.length % 2 === 1 ? "col-span-2 overflow-hidden p-0 xl:col-span-1" : "overflow-hidden p-0"}
          >
            <div className="border-b border-[var(--line)] px-4 py-3.5 sm:px-5 sm:py-4">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">{metric.label}</p>
              <p className="mt-2.5 text-xl font-semibold tracking-tight text-slate-950 sm:mt-3 sm:text-3xl">
                {renderMetricValue(metric)}
              </p>
            </div>
            <div className="bg-[var(--accent-soft)]/55 px-4 py-2.5 text-[13px] text-slate-600 sm:px-5 sm:py-3 sm:text-sm">
              {metric.detail}
            </div>
          </Card>
        ))}
      </section>

      <div className="grid gap-4 md:hidden">
        {foremanRows.map((row) => (
          <Card key={row.foreman.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-950">{row.foreman.name}</h2>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-400">
                  {row.jobsCount} completed jobs
                </p>
              </div>
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-strong)]">
                {formatCurrency(row.performancePay)}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Revenue</p>
                <p className="mt-2 font-semibold text-slate-950">{formatCurrency(row.revenue)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Rev / Hr</p>
                <p className="mt-2 font-semibold text-slate-950">{formatCurrency(row.revenuePerHour)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Budget Rate</p>
                <p className="mt-2 font-semibold text-slate-950">{formatPercent(row.budgetRate)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Non-Revenue</p>
                <p className="mt-2 font-semibold text-slate-950">{formatCurrency(row.nonRevenuePay)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Performance</p>
                <p className="mt-2 font-semibold text-[var(--accent-strong)]">
                  {formatCurrency(row.performancePay)}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-3 py-3">
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Potential</p>
                <p className="mt-2 font-semibold text-slate-950">{formatCurrency(row.potentialBonus)}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="hidden p-0 md:block">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Foreman Performance</h2>
            <p className="mt-1 text-sm text-slate-500">Completed-job stats for the selected range.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Foreman</th>
                <th className="px-5 py-3 font-medium">Revenue</th>
                <th className="px-5 py-3 font-medium">Rev / Hr</th>
                <th className="px-5 py-3 font-medium">Budget Rate</th>
                <th className="px-5 py-3 font-medium">Non-Revenue Pay</th>
                <th className="px-5 py-3 font-medium">Performance Pay</th>
                <th className="px-5 py-3 font-medium">Potential Bonus</th>
              </tr>
            </thead>
            <tbody>
              {foremanRows.map((row) => (
                <tr key={row.foreman.id} className="border-t border-[var(--line)] text-slate-700">
                  <td className="px-5 py-4">
                    <div>
                      <p className="font-semibold text-slate-950">{row.foreman.name}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">
                        {row.jobsCount} completed jobs
                      </p>
                    </div>
                  </td>
                  <td className="px-5 py-4">{formatCurrency(row.revenue)}</td>
                  <td className="px-5 py-4">{formatCurrency(row.revenuePerHour)}</td>
                  <td className="px-5 py-4">{formatPercent(row.budgetRate)}</td>
                  <td className="px-5 py-4">{formatCurrency(row.nonRevenuePay)}</td>
                  <td className="px-5 py-4 font-semibold text-[var(--accent-strong)]">
                    {formatCurrency(row.performancePay)}
                  </td>
                  <td className="px-5 py-4">{formatCurrency(row.potentialBonus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
