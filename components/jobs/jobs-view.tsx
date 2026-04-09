"use client";

import { useState } from "react";
import Papa from "papaparse";
import { AlertTriangle, ChevronDown, PencilLine, Upload } from "lucide-react";
import { getJobBreakdown } from "@/lib/calculations";
import { seedData } from "@/lib/mock-data";
import type {
  AppUser,
  Classification,
  ImportedCsvJob,
  Job,
  JobClassification,
  JobStatus,
  JobWorker,
  SeedData,
} from "@/lib/types";
import { cn, formatCurrency, formatDateTimeLabel, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { SectionHeader } from "@/components/ui/section-header";

type JobsViewProps = {
  data?: SeedData;
};

type JobDraft = {
  title: string;
  foremanId: string;
  date: string;
  revenue: number;
  budget: number;
  deductions: number;
  status: JobStatus;
  laborHours: number;
  nonRevenuePay: number;
  workerIds: string[];
  classificationIds: string[];
};

type ImportSummary = {
  count: number;
  duplicateCount: number;
  invalidCount: number;
  blockedCount: number;
  fileName: string;
  unmatchedTechs: string[];
};

type UploadPreviewRow = ImportedCsvJob & {
  foremanId: string;
  foremanName: string;
  workerIds: string[];
  workerNames: string[];
  unmatchedTechs: string[];
  issues: string[];
  duplicate: boolean;
  canImport: boolean;
};

type UploadPreview = {
  fileName: string;
  detectedColumns: string[];
  rows: UploadPreviewRow[];
  invalidRowCount: number;
  duplicateCount: number;
  importableCount: number;
  unresolvedTechs: string[];
  parseErrors: string[];
};

type EditableNumberProps = {
  value: number;
  onSave: (nextValue: number) => void;
  format: (value: number) => string;
  step?: number;
  min?: number;
  className?: string;
};

const statusOptions: JobStatus[] = ["Completed", "Pending", "Not Completed"];

const statusStyles: Record<JobStatus, string> = {
  Completed: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  Pending: "bg-amber-100 text-amber-700 ring-amber-200",
  "Not Completed": "bg-rose-100 text-rose-700 ring-rose-200",
};

const emptyDraft = (data: SeedData): JobDraft => ({
  title: "",
  foremanId: data.users.find((user) => user.role === "Foreman")?.id ?? "",
  date: data.jobs[0]?.date ?? "2026-04-01",
  revenue: 0,
  budget: 0,
  deductions: 0,
  status: "Completed",
  laborHours: 0,
  nonRevenuePay: 0,
  workerIds: [],
  classificationIds: [],
});

function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function splitTechs(rawTechs: string) {
  return rawTechs
    .split(/[,&/;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseCurrency(value: string) {
  const normalized = value.replace(/[^0-9.-]/g, "");
  return normalized ? Number(normalized) : 0;
}

function normalizeCsvDate(rawValue: string) {
  const trimmed = rawValue.trim();

  if (!trimmed) {
    return "";
  }

  const directDate = new Date(trimmed);
  if (!Number.isNaN(directDate.getTime())) {
    return directDate.toISOString().slice(0, 10);
  }

  const segments = trimmed.split(/[/-]/);
  if (segments.length === 3) {
    const [first, second, third] = segments;
    const month = first.padStart(2, "0");
    const day = second.padStart(2, "0");
    const year = third.length === 2 ? `20${third}` : third;
    return `${year}-${month}-${day}`;
  }

  return "";
}

function headerMatches(header: string, candidate: string) {
  const normalizedHeader = normalizeHeader(header);
  const normalizedCandidate = normalizeHeader(candidate);

  return (
    normalizedHeader === normalizedCandidate ||
    normalizedHeader.includes(normalizedCandidate) ||
    normalizedCandidate.includes(normalizedHeader)
  );
}

function getCellValues(row: Record<string, unknown>, candidates: string[]) {
  return Object.entries(row)
    .filter(([key]) => candidates.some((candidate) => headerMatches(key, candidate)))
    .map(([, value]) => String(value ?? "").trim())
    .filter(Boolean);
}

function getCellValue(row: Record<string, unknown>, candidates: string[]) {
  return getCellValues(row, candidates)[0] ?? "";
}

function getDuplicateKey(input: {
  housecallProId?: string | undefined;
  title: string;
  date: string;
}) {
  if (input.housecallProId) {
    return `hcp:${input.housecallProId.trim().toLowerCase()}`;
  }

  return `job:${input.date}:${normalizeName(input.title)}`;
}

function techMatchesUser(tech: string, user: AppUser) {
  const normalizedTech = normalizeName(tech);
  const normalizedUser = normalizeName(user.name);

  if (!normalizedTech || !normalizedUser) {
    return false;
  }

  if (
    normalizedTech === normalizedUser ||
    normalizedTech.includes(normalizedUser) ||
    normalizedUser.includes(normalizedTech)
  ) {
    return true;
  }

  const techTokens = normalizedTech.split(" ").filter(Boolean);
  const userTokens = normalizedUser.split(" ").filter(Boolean);
  const overlap = userTokens.filter((token) => techTokens.includes(token));

  if (overlap.length >= Math.min(2, techTokens.length, userTokens.length)) {
    return true;
  }

  return (
    overlap.length >= 1 &&
    (techTokens[0] === userTokens[0] || techTokens.at(-1) === userTokens.at(-1))
  );
}

function mapCsvRow(row: Record<string, unknown>): ImportedCsvJob | null {
  const title = getCellValue(row, ["Job Name", "Name", "Job", "Title", "Project Name"]);
  const date = normalizeCsvDate(
    getCellValue(row, ["Date", "Scheduled Date", "Job Date", "Completed On", "Start Date"]),
  );
  const revenue = parseCurrency(
    getCellValue(row, [
      "Revenue",
      "Collected Revenue",
      "Invoice Total",
      "Amount",
      "Total",
      "Gross Revenue",
      "Job Total",
    ]),
  );
  const techs = Array.from(
    new Set(
      getCellValues(row, [
        "Techs",
        "Technicians",
        "Assigned Techs",
        "Assigned Employees",
        "Assigned To",
        "Employees",
        "Technician",
        "Employee",
        "Tech",
      ]).flatMap(splitTechs),
    ),
  );
  const housecallProId = getCellValue(row, [
    "Job ID",
    "Job Number",
    "Housecall Pro ID",
    "Invoice Number",
    "Opportunity ID",
  ]);

  if (!title || !date) {
    return null;
  }

  return {
    title,
    date,
    revenue,
    techs,
    housecallProId: housecallProId || undefined,
  };
}

function EditableNumber({
  value,
  onSave,
  format,
  step = 0.01,
  min = 0,
  className,
}: EditableNumberProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value.toString());

  const commit = () => {
    const parsed = Number(draft);
    if (Number.isFinite(parsed)) {
      onSave(Math.max(min, parsed));
    }
    setEditing(false);
  };

  const cancel = () => {
    setDraft(value.toString());
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        autoFocus
        type="number"
        min={min}
        step={step}
        value={draft}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === "Enter") {
            commit();
          }
          if (event.key === "Escape") {
            cancel();
          }
        }}
        className={cn(
          "h-9 w-28 rounded-xl border border-[var(--accent)] bg-white px-3 text-right font-semibold text-slate-950 outline-none",
          className,
        )}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        setDraft(value.toString());
        setEditing(true);
      }}
      className={cn(
        "group inline-flex items-center justify-end gap-2 rounded-xl border border-transparent px-2 py-1 font-semibold text-slate-950 transition hover:border-[var(--line)] hover:bg-slate-50",
        className,
      )}
    >
      <span>{format(value)}</span>
      <PencilLine className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-[var(--accent-strong)]" />
    </button>
  );
}

export function JobsView({ data = seedData }: JobsViewProps) {
  const [jobs, setJobs] = useState(data.jobs);
  const [jobWorkers, setJobWorkers] = useState(data.jobWorkers);
  const [jobClassifications, setJobClassifications] = useState(data.jobClassifications);
  const [draft, setDraft] = useState<JobDraft>(emptyDraft(data));
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(jobs[0]?.id ?? null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isParsingUpload, setIsParsingUpload] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<UploadPreview | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const runtimeData: SeedData = {
    users: data.users,
    classifications: data.classifications,
    jobs,
    jobWorkers,
    jobClassifications,
  };
  const foremen = data.users.filter((user) => user.role === "Foreman");
  const workers = data.users.filter((user) => user.role === "Worker");
  const crewUsers = data.users.filter(
    (user) => user.role === "Foreman" || user.role === "Worker",
  );
  const orderedJobs = [...jobs].sort((left, right) => right.date.localeCompare(left.date));

  const updateJob = (jobId: string, updates: Partial<Job>) => {
    setJobs((current) =>
      current.map((job) => (job.id === jobId ? { ...job, ...updates } : job)),
    );
  };

  const cycleJobStatus = (jobId: string) => {
    setJobs((current) =>
      current.map((job) => {
        if (job.id !== jobId) {
          return job;
        }

        const currentIndex = statusOptions.indexOf(job.status);
        return {
          ...job,
          status: statusOptions[(currentIndex + 1) % statusOptions.length],
        };
      }),
    );
  };

  const handleCreateJob = () => {
    if (!draft.title.trim() || !draft.foremanId || !draft.date) {
      return;
    }

    const jobId = `job-${crypto.randomUUID().slice(0, 8)}`;
    const nextJob: Job = {
      id: jobId,
      title: draft.title.trim(),
      foremanId: draft.foremanId,
      date: draft.date,
      totalCollectedRevenue: draft.revenue,
      budget: draft.budget,
      status: draft.status,
      deductions: draft.deductions,
      laborHours: draft.laborHours,
      nonRevenuePay: draft.nonRevenuePay,
      createdAt: new Date().toISOString(),
    };
    const nextWorkers: JobWorker[] = draft.workerIds.map((userId) => ({ jobId, userId }));
    const nextClassifications: JobClassification[] = draft.classificationIds.map((classificationId) => ({
      jobId,
      classificationId,
    }));

    setJobs((current) => [nextJob, ...current]);
    setJobWorkers((current) => [...current, ...nextWorkers]);
    setJobClassifications((current) => [...current, ...nextClassifications]);
    setExpandedJobId(jobId);
    setManualModalOpen(false);
    setDraft(emptyDraft(data));
  };

  const parseUploadFile = (file: File) => {
    setIsParsingUpload(true);
    setUploadError(null);
    setUploadPreview(null);

    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      complete: (results) => {
        const detectedColumns = results.meta.fields ?? [];
        const parseErrors = results.errors.map((error) => error.message);
        const existingKeys = new Set(jobs.map((job) => getDuplicateKey(job)));
        const unresolvedTechs = new Set<string>();
        const rows: UploadPreviewRow[] = [];
        let invalidRowCount = 0;

        for (const rawRow of results.data) {
          const mappedRow = mapCsvRow(rawRow);
          if (!mappedRow) {
            invalidRowCount += 1;
            continue;
          }

          const matchedUsers = crewUsers.filter((user) =>
            mappedRow.techs.some((tech) => techMatchesUser(tech, user)),
          );
          const matchedForeman = matchedUsers.find((user) => user.role === "Foreman");
          const matchedWorkers = matchedUsers.filter((user) => user.role === "Worker");
          const unmatchedTechs = mappedRow.techs.filter(
            (tech) => !matchedUsers.some((user) => techMatchesUser(tech, user)),
          );

          for (const tech of unmatchedTechs) {
            unresolvedTechs.add(tech);
          }

          const duplicateKey = getDuplicateKey(mappedRow);
          const duplicate = existingKeys.has(duplicateKey);
          if (!duplicate) {
            existingKeys.add(duplicateKey);
          }

          const issues: string[] = [];
          if (!matchedForeman) {
            issues.push("No foreman match");
          }
          if (unmatchedTechs.length > 0) {
            issues.push(`Unmatched techs: ${unmatchedTechs.join(", ")}`);
          }
          if (duplicate) {
            issues.push("Duplicate job already in list");
          }

          rows.push({
            ...mappedRow,
            foremanId: matchedForeman?.id ?? "",
            foremanName: matchedForeman?.name ?? "Needs foreman assignment",
            workerIds: matchedWorkers.map((user) => user.id),
            workerNames: matchedWorkers.map((user) => user.name),
            unmatchedTechs,
            issues,
            duplicate,
            canImport: Boolean(matchedForeman) && !duplicate,
          });
        }

        const duplicateCount = rows.filter((row) => row.duplicate).length;
        const importableCount = rows.filter((row) => row.canImport).length;

        if (rows.length === 0 && invalidRowCount > 0) {
          setUploadError("No valid jobs were detected in that file. Check the exported columns and try again.");
        }

        setUploadPreview({
          fileName: file.name,
          detectedColumns,
          rows,
          invalidRowCount,
          duplicateCount,
          importableCount,
          unresolvedTechs: Array.from(unresolvedTechs).sort(),
          parseErrors,
        });
        setIsParsingUpload(false);
      },
      error: () => {
        setUploadError("That CSV could not be parsed. Please export again from Housecall Pro and retry.");
        setIsParsingUpload(false);
      },
    });
  };

  const commitUploadPreview = () => {
    if (!uploadPreview) {
      return;
    }

    const importableRows = uploadPreview.rows.filter((row) => row.canImport);
    if (importableRows.length === 0) {
      return;
    }

    const importedJobs: Job[] = importableRows.map((row) => ({
      id: `job-import-${crypto.randomUUID().slice(0, 8)}`,
      housecallProId: row.housecallProId,
      title: row.title,
      foremanId: row.foremanId,
      date: row.date,
      totalCollectedRevenue: row.revenue,
      budget: 0,
      status: "Completed",
      deductions: 0,
      laborHours: 0,
      nonRevenuePay: 0,
      createdAt: new Date().toISOString(),
    }));

    const importedWorkers: JobWorker[] = importableRows.flatMap((row, index) =>
      row.workerIds.map((userId) => ({
        jobId: importedJobs[index].id,
        userId,
      })),
    );

    setJobs((current) => [...importedJobs, ...current]);
    setJobWorkers((current) => [...current, ...importedWorkers]);
    setImportSummary({
      count: importedJobs.length,
      duplicateCount: uploadPreview.duplicateCount,
      invalidCount: uploadPreview.invalidRowCount,
      blockedCount: uploadPreview.rows.filter((row) => !row.canImport && !row.duplicate).length,
      fileName: uploadPreview.fileName,
      unmatchedTechs: uploadPreview.unresolvedTechs,
    });
    setExpandedJobId(importedJobs[0]?.id ?? null);
    setUploadModalOpen(false);
    setUploadPreview(null);
    setUploadError(null);
  };

  const openUploadModal = () => {
    setUploadModalOpen(true);
    setUploadPreview(null);
    setUploadError(null);
    setDragActive(false);
  };

  const renderJobDetails = (job: Job, breakdown: ReturnType<typeof getJobBreakdown>, displayPool: number, displaySplit: number) => (
    <div className="grid gap-3 sm:gap-4 lg:grid-cols-2 xl:grid-cols-[1.1fr_1.1fr_0.8fr]">
      <Card className="bg-white">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">
            Applied Classifications
          </p>
          <span className="text-xs text-slate-400">Rates managed in Classifications</span>
        </div>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          {breakdown.classifications.length > 0 ? (
            breakdown.classifications.map((classification: Classification) => (
              <div
                key={classification.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2"
              >
                <span>{classification.title}</span>
                <span className="font-semibold text-slate-950">
                  {classification.type === "Percentage"
                    ? `${classification.rate}%`
                    : formatCurrency(classification.rate)}
                </span>
              </div>
            ))
          ) : (
            <p>No bonus structure attached.</p>
          )}
        </div>
      </Card>

      <Card className="bg-white">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">Calculation</p>
          <span className="text-xs text-slate-400">Click a source value to edit</span>
        </div>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2">
            <span>Collected revenue</span>
            <EditableNumber
              value={job.totalCollectedRevenue}
              onSave={(nextValue) => updateJob(job.id, { totalCollectedRevenue: nextValue })}
              format={formatCurrency}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2">
            <span>Budget</span>
            <EditableNumber
              value={job.budget}
              onSave={(nextValue) => updateJob(job.id, { budget: nextValue })}
              format={formatCurrency}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2">
            <span>Deductions</span>
            <EditableNumber
              value={job.deductions}
              onSave={(nextValue) => updateJob(job.id, { deductions: nextValue })}
              format={formatCurrency}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2">
            <span>Labor hours</span>
            <EditableNumber
              value={job.laborHours}
              onSave={(nextValue) => updateJob(job.id, { laborHours: nextValue })}
              format={(value) => `${formatNumber(value)} hrs`}
              step={0.25}
            />
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2">
            <span>Non-revenue pay</span>
            <EditableNumber
              value={job.nonRevenuePay}
              onSave={(nextValue) => updateJob(job.id, { nonRevenuePay: nextValue })}
              format={formatCurrency}
            />
          </div>
          <div className="flex justify-between gap-3 pt-2">
            <span>Classification total</span>
            <span className="font-semibold text-slate-950">{formatCurrency(breakdown.classificationTotal)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span>Performance pool</span>
            <span className="font-semibold text-slate-950">{formatCurrency(displayPool)}</span>
          </div>
          <div className="flex justify-between gap-3 border-t border-[var(--line)] pt-2">
            <span>Split per person</span>
            <span className="font-semibold text-[var(--accent-strong)]">{formatCurrency(displaySplit)}</span>
          </div>
        </div>
      </Card>

      <Card className="bg-white lg:col-span-2 xl:col-span-1">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">Status & Crew</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {statusOptions.map((status) => (
            <button
              key={status}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                updateJob(job.id, { status });
              }}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ring-1 ring-inset transition",
                job.status === status
                  ? statusStyles[status]
                  : "bg-white text-slate-500 ring-slate-200 hover:bg-slate-50",
              )}
            >
              {status}
            </button>
          ))}
        </div>
        <div className="mt-4 space-y-3 text-sm text-slate-600">
          <div className="flex justify-between gap-3">
            <span>Housecall Pro ID</span>
            <span className="font-semibold text-slate-950">{job.housecallProId ?? "Not linked"}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span>Foreman</span>
            <span className="font-semibold text-slate-950">{breakdown.foreman?.name ?? "Unassigned"}</span>
          </div>
        </div>
        <div className="mt-4 border-t border-[var(--line)] pt-4">
          <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Participants</p>
          <div className="mt-3 space-y-2 text-sm text-slate-600">
            {[breakdown.foreman, ...breakdown.workers].filter(Boolean).map((person) => (
              <div
                key={person.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-2"
              >
                <span>{person.name}</span>
                <span className="font-semibold text-slate-950">{formatCurrency(displaySplit)}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );

  return (
    <div className="space-y-6 md:space-y-8">
      <SectionHeader
        eyebrow="Job Intake"
        title="Jobs"
        description="Create jobs manually or import Housecall Pro CSV files. Expand any job to adjust inputs and watch the split recalculate immediately."
        action={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-row sm:flex-wrap">
            <Button className="w-full sm:w-auto" variant="secondary" onClick={() => setManualModalOpen(true)}>
              Manual New Job
            </Button>
            <Button className="w-full sm:w-auto" onClick={openUploadModal}>Upload Housecall Pro CSV</Button>
          </div>
        }
      />

      {importSummary ? (
        <Card className="bg-[var(--accent-soft)]/70">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-950">
                Imported {importSummary.count} jobs from {importSummary.fileName}.
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Skipped duplicates: {importSummary.duplicateCount} | skipped invalid rows: {importSummary.invalidCount}
                {" | "}
                held for review: {importSummary.blockedCount}
              </p>
            </div>
            <p className="text-sm text-slate-600">
              Unmatched tech names:{" "}
              {importSummary.unmatchedTechs.length > 0 ? importSummary.unmatchedTechs.join(", ") : "none"}
            </p>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 md:hidden">
        {orderedJobs.map((job) => {
          const breakdown = getJobBreakdown(job, runtimeData);
          const isExpanded = expandedJobId === job.id;
          const displayPool = job.status === "Not Completed" ? 0 : breakdown.performancePool;
          const displaySplit = job.status === "Not Completed" ? 0 : breakdown.splitAmount;

          return (
            <Card key={job.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-semibold text-slate-950">{job.title}</p>
                  <p className="mt-1 text-sm text-slate-500">{formatDateTimeLabel(job.date)}</p>
                  <p className="mt-2 text-sm text-slate-600">Foreman: {breakdown.foreman?.name ?? "Unassigned"}</p>
                </div>
                <button
                  type="button"
                  onClick={() => cycleJobStatus(job.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ring-1 ring-inset transition",
                    statusStyles[job.status],
                  )}
                >
                  {job.status}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-50 px-3 py-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Revenue</p>
                  <p className="mt-2 font-semibold text-slate-950">{formatCurrency(job.totalCollectedRevenue)}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-3 py-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Bonus Pool</p>
                  <p className="mt-2 font-semibold text-[var(--accent-strong)]">{formatCurrency(displayPool)}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setExpandedJobId((current) => (current === job.id ? null : job.id))}
                className="mt-4 flex w-full items-center justify-between rounded-2xl border border-[var(--line)] px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <span>{isExpanded ? "Hide calculations" : "Open calculations"}</span>
                <ChevronDown className={`h-4 w-4 transition ${isExpanded ? "rotate-180" : "rotate-0"}`} />
              </button>

              {isExpanded ? <div className="mt-4">{renderJobDetails(job, breakdown, displayPool, displaySplit)}</div> : null}
            </Card>
          );
        })}
      </div>

      <Card className="hidden p-0 md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium">Foreman</th>
                <th className="px-5 py-3 font-medium">Revenue</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Bonus Pool</th>
              </tr>
            </thead>
            {orderedJobs.map((job) => {
              const breakdown = getJobBreakdown(job, runtimeData);
              const isExpanded = expandedJobId === job.id;
              const displayPool = job.status === "Not Completed" ? 0 : breakdown.performancePool;
              const displaySplit = job.status === "Not Completed" ? 0 : breakdown.splitAmount;

              return (
                <tbody key={job.id}>
                  <tr
                    className="cursor-pointer border-t border-[var(--line)] text-slate-700 transition hover:bg-white/80"
                    onClick={() => setExpandedJobId((current) => (current === job.id ? null : job.id))}
                  >
                    <td className="px-5 py-4">{formatDateTimeLabel(job.date)}</td>
                    <td className="px-5 py-4 font-semibold text-slate-950">{job.title}</td>
                    <td className="px-5 py-4">{breakdown.foreman?.name ?? "Unassigned"}</td>
                    <td className="px-5 py-4">{formatCurrency(job.totalCollectedRevenue)}</td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          cycleJobStatus(job.id);
                        }}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ring-1 ring-inset transition hover:opacity-90",
                          statusStyles[job.status],
                        )}
                      >
                        {job.status}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-[var(--accent-strong)]">
                          {formatCurrency(displayPool)}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition ${isExpanded ? "rotate-180" : "rotate-0"}`}
                        />
                      </div>
                    </td>
                  </tr>
                  {isExpanded ? (
                    <tr className="border-t border-[var(--line)] bg-slate-50/70">
                      <td colSpan={6} className="px-5 py-5">
                        {renderJobDetails(job, breakdown, displayPool, displaySplit)}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              );
            })}
          </table>
        </div>
      </Card>

      <Modal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        title="Manual New Job"
        description="Capture the job details, assign the crew, and attach classifications."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-slate-700 md:col-span-2">
            <span>Title</span>
            <input
              value={draft.title}
              onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
              placeholder="Basement drainage"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Foreman</span>
            <select
              value={draft.foremanId}
              onChange={(event) => setDraft((current) => ({ ...current, foremanId: event.target.value }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            >
              {foremen.map((foreman) => (
                <option key={foreman.id} value={foreman.id}>
                  {foreman.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Date</span>
            <input
              type="date"
              value={draft.date}
              onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Collected Revenue</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.revenue}
              onChange={(event) => setDraft((current) => ({ ...current, revenue: Number(event.target.value) }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Budget</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.budget}
              onChange={(event) => setDraft((current) => ({ ...current, budget: Number(event.target.value) }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Deductions</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.deductions}
              onChange={(event) => setDraft((current) => ({ ...current, deductions: Number(event.target.value) }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Status</span>
            <select
              value={draft.status}
              onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as JobStatus }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Labor Hours</span>
            <input
              type="number"
              min="0"
              step="0.25"
              value={draft.laborHours}
              onChange={(event) => setDraft((current) => ({ ...current, laborHours: Number(event.target.value) }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Non-Revenue Pay</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.nonRevenuePay}
              onChange={(event) => setDraft((current) => ({ ...current, nonRevenuePay: Number(event.target.value) }))}
              className="h-11 w-full rounded-2xl border border-[var(--line)] px-4 outline-none transition focus:border-[var(--accent)]"
            />
          </label>

          <div className="space-y-3 md:col-span-2">
            <p className="text-sm font-medium text-slate-700">Assign Workers</p>
            <div className="grid gap-2 md:grid-cols-2">
              {workers.map((worker) => (
                <label
                  key={worker.id}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-slate-50/70 px-4 py-3 text-sm text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={draft.workerIds.includes(worker.id)}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        workerIds: event.target.checked
                          ? [...current.workerIds, worker.id]
                          : current.workerIds.filter((userId) => userId !== worker.id),
                      }))
                    }
                  />
                  <span>{worker.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-3 md:col-span-2">
            <p className="text-sm font-medium text-slate-700">Applied Classifications</p>
            <div className="grid gap-2 md:grid-cols-2">
              {data.classifications.map((classification) => (
                <label
                  key={classification.id}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-slate-50/70 px-4 py-3 text-sm text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={draft.classificationIds.includes(classification.id)}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        classificationIds: event.target.checked
                          ? [...current.classificationIds, classification.id]
                          : current.classificationIds.filter((id) => id !== classification.id),
                      }))
                    }
                  />
                  <span>
                    {classification.title}{" "}
                    <span className="text-slate-400">
                      ({classification.type === "Percentage" ? `${classification.rate}%` : formatCurrency(classification.rate)})
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" className="w-full sm:w-auto" onClick={() => setManualModalOpen(false)}>
            Cancel
          </Button>
          <Button className="w-full sm:w-auto" onClick={handleCreateJob}>Create Job</Button>
        </div>
      </Modal>

      <Modal
        open={uploadModalOpen}
        onClose={() => {
          setUploadModalOpen(false);
          setDragActive(false);
        }}
        title="Upload Housecall Pro CSV"
        description="Drop in the export, preview the mapped jobs, then import only the rows that are ready."
      >
        <div className="space-y-5">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragActive(false);
              const file = event.dataTransfer.files[0];
              if (file) {
                parseUploadFile(file);
              }
            }}
            className={cn(
              "rounded-[28px] border-2 border-dashed p-8 text-center transition",
              dragActive ? "border-[var(--accent)] bg-[var(--accent-soft)]/60" : "border-[var(--line)] bg-slate-50/80",
            )}
          >
            <Upload className="mx-auto h-8 w-8 text-[var(--accent-strong)]" />
            <p className="mt-4 text-base font-semibold text-slate-950">
              {isParsingUpload ? "Parsing Housecall Pro export..." : "Drag and drop a CSV here"}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Expected columns include job title, date, revenue, and assigned techs.
            </p>
            <label className="mt-5 inline-flex cursor-pointer items-center justify-center rounded-2xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]">
              Choose CSV
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    parseUploadFile(file);
                  }
                }}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2 text-xs text-slate-500">
            {["Job Name", "Revenue", "Date", "Techs", "Job Number"].map((column) => (
              <span key={column} className="rounded-full bg-slate-100 px-3 py-1 font-medium">
                {column}
              </span>
            ))}
          </div>

          {uploadError ? (
            <Card className="border border-rose-200 bg-rose-50">
              <div className="flex items-start gap-3 text-sm text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{uploadError}</p>
              </div>
            </Card>
          ) : null}

          {uploadPreview ? (
            <>
              <div className="grid gap-3 md:grid-cols-4">
                <Card className="bg-slate-50">
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">Ready</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
                    {uploadPreview.importableCount}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">Rows ready to import.</p>
                </Card>
                <Card className="bg-slate-50">
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">Duplicates</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
                    {uploadPreview.duplicateCount}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">Already in the jobs list.</p>
                </Card>
                <Card className="bg-slate-50">
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">Skipped</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
                    {uploadPreview.invalidRowCount}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">Rows missing a usable title or date.</p>
                </Card>
                <Card className="bg-slate-50">
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-400">Unmatched Techs</p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
                    {uploadPreview.unresolvedTechs.length}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">Names that need review.</p>
                </Card>
              </div>

              <Card className="bg-white">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{uploadPreview.fileName}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Detected columns: {uploadPreview.detectedColumns.join(", ") || "none"}
                    </p>
                  </div>
                  {uploadPreview.parseErrors.length > 0 ? (
                    <div className="rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-700">
                      Parser notes: {uploadPreview.parseErrors.join(", ")}
                    </div>
                  ) : null}
                </div>
              </Card>

              <Card className="p-0">
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-50/80 text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-medium">Date</th>
                        <th className="px-5 py-3 font-medium">Job</th>
                        <th className="px-5 py-3 font-medium">Revenue</th>
                        <th className="px-5 py-3 font-medium">Foreman</th>
                        <th className="px-5 py-3 font-medium">Workers</th>
                        <th className="px-5 py-3 font-medium">Issues</th>
                      </tr>
                    </thead>
                    <tbody>
                      {uploadPreview.rows.map((row, index) => (
                        <tr key={`${row.title}-${row.date}-${index}`} className="border-t border-[var(--line)]">
                          <td className="px-5 py-4 text-slate-600">{row.date}</td>
                          <td className="px-5 py-4 font-semibold text-slate-950">{row.title}</td>
                          <td className="px-5 py-4 text-slate-600">{formatCurrency(row.revenue)}</td>
                          <td className="px-5 py-4 text-slate-600">{row.foremanName}</td>
                          <td className="px-5 py-4 text-slate-600">
                            {row.workerNames.length > 0 ? row.workerNames.join(", ") : "No worker match"}
                          </td>
                          <td className="px-5 py-4">
                            {row.issues.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {row.issues.map((issue) => (
                                  <span
                                    key={issue}
                                    className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700"
                                  >
                                    {issue}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                                Ready
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button
                  variant="secondary"
                  className="w-full sm:w-auto"
                  onClick={() => {
                    setUploadPreview(null);
                    setUploadError(null);
                  }}
                >
                  Choose Different File
                </Button>
                <Button
                  className="w-full sm:w-auto"
                  onClick={commitUploadPreview}
                  disabled={uploadPreview.importableCount === 0}
                >
                  Import {uploadPreview.importableCount} Jobs
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
