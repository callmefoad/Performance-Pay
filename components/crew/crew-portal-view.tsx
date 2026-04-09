import { Card } from "@/components/ui/card";
import type { CrewPortalSummary } from "@/lib/types";
import { formatCurrency, formatDateTimeLabel } from "@/lib/utils";

type CrewPortalViewProps = {
  summary: CrewPortalSummary;
};

export function CrewPortalView({ summary }: CrewPortalViewProps) {
  return (
    <div className="mx-auto min-h-screen max-w-md px-3 py-4 sm:px-4 sm:py-6">
      <div className="space-y-4 sm:space-y-5">
        <header>
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--accent-strong)]">Crew Portal</p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 sm:mt-2 sm:text-3xl">
            {summary.user.name}
          </h1>
          <p className="mt-2 hidden text-sm leading-6 text-slate-500 sm:block">
            Weekly performance view for {summary.weekRange.from} through {summary.weekRange.to}.
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <Card>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">Potential Bonus</p>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--accent-strong)] sm:text-3xl">
              {formatCurrency(summary.potentialBonus)}
            </p>
          </Card>
          <Card>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-slate-400">Revenue / Hr</p>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {formatCurrency(summary.revenuePerHour)}
            </p>
          </Card>
        </div>

        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Completed Jobs This Week</h2>
              <p className="mt-1 text-sm text-slate-500">Read-only job history for assigned work.</p>
            </div>
            <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-strong)]">
              {summary.assignedJobs.length} jobs
            </span>
          </div>

          <div className="mt-5 space-y-3">
            {summary.assignedJobs.map((job) => (
              <div key={job.job.id} className="rounded-[22px] border border-[var(--line)] bg-slate-50/80 p-3 sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-slate-950">{job.job.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{formatDateTimeLabel(job.job.date)}</p>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                    {job.job.status}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
                  <div className="rounded-2xl bg-white px-3 py-3">
                    <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Collected</p>
                    <p className="mt-2 font-semibold text-slate-950">
                      {formatCurrency(job.job.totalCollectedRevenue)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white px-3 py-3">
                    <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Your Split</p>
                    <p className="mt-2 font-semibold text-[var(--accent-strong)]">
                      {formatCurrency(job.splitAmount)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
