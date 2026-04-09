import Papa from "papaparse";
import { addYears, isValid, parse, parseISO } from "date-fns";
import type {
  Classification,
  DateRangeValue,
  Job,
  PayrollComputedRow,
  PayrollCsvRow,
  PayrollPreview,
  SeedData,
} from "@/lib/types";

export const PAYROLL_CSV_HEADERS: Array<keyof PayrollCsvRow> = [
  "Name",
  "EE Code",
  "Earning Code",
  "Hours or Amount",
  "Normal Hours",
  "Hourly Pay",
  "OT Hours",
  "OT Pay",
];

function roundToTwo(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatPayrollNumber(value: number) {
  return roundToTwo(value).toFixed(2);
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function isDateInRange(date: string, range: DateRangeValue) {
  const parsedDate = parseISO(date);

  return parsedDate >= parseISO(range.from) && parsedDate <= parseISO(range.to);
}

function getJobsInRange(data: SeedData, range: DateRangeValue) {
  return data.jobs.filter((job) => isDateInRange(job.date, range));
}

function getUsersById(data: SeedData) {
  return new Map(data.users.map((user) => [user.id, user]));
}

function getClassificationsForJob(jobId: string, data: SeedData): Classification[] {
  const classificationById = new Map(data.classifications.map((classification) => [classification.id, classification]));

  return data.jobClassifications
    .filter((item) => item.jobId === jobId)
    .map((item) => classificationById.get(item.classificationId))
    .filter((classification): classification is Classification => Boolean(classification));
}

function getParticipantIds(job: Job, data: SeedData) {
  const workerIds = data.jobWorkers.filter((worker) => worker.jobId === job.id).map((worker) => worker.userId);
  return Array.from(new Set([job.foremanId, ...workerIds]));
}

function getPerformancePool(job: Job, data: SeedData) {
  const classificationTotal = sum(
    getClassificationsForJob(job.id, data).map((classification) =>
      classification.type === "Percentage"
        ? (job.totalCollectedRevenue * classification.rate) / 100
        : classification.rate,
    ),
  );

  return Math.max(roundToTwo(classificationTotal - job.deductions), 0);
}

function getHoursByUserForJob(job: Job, data: SeedData) {
  const participantIds = getParticipantIds(job, data);
  const assignments = data.jobWorkers.filter((worker) => worker.jobId === job.id);
  const explicitHours = new Map(
    assignments
      .filter((assignment) => assignment.hoursWorked !== null && assignment.hoursWorked !== undefined)
      .map((assignment) => [assignment.userId, roundToTwo(assignment.hoursWorked ?? 0)]),
  );
  const hoursByUser = new Map<string, number>();

  if (participantIds.length === 0 || job.laborHours <= 0) {
    return hoursByUser;
  }

  const totalExplicitWorkerHours = sum(Array.from(explicitHours.values()));
  const workerIds = assignments.map((assignment) => assignment.userId);
  const hasForemanHours = job.foremanHoursWorked !== null && job.foremanHoursWorked !== undefined;
  const explicitForemanHours = hasForemanHours ? roundToTwo(job.foremanHoursWorked ?? 0) : 0;

  if (!hasForemanHours && explicitHours.size === 0) {
    const sharedHours = roundToTwo(job.laborHours / participantIds.length);
    for (const participantId of participantIds) {
      hoursByUser.set(participantId, sharedHours);
    }
    return hoursByUser;
  }

  for (const [userId, hoursWorked] of explicitHours.entries()) {
    hoursByUser.set(userId, hoursWorked);
  }

  if (hasForemanHours) {
    hoursByUser.set(job.foremanId, explicitForemanHours);
  }

  const remainingHours = Math.max(
    roundToTwo(job.laborHours - totalExplicitWorkerHours - explicitForemanHours),
    0,
  );
  const unassignedWorkerIds = workerIds.filter((workerId) => !explicitHours.has(workerId));
  const sharedRemainderIds = hasForemanHours ? unassignedWorkerIds : [job.foremanId, ...unassignedWorkerIds];

  if (sharedRemainderIds.length === 0) {
    return hoursByUser;
  }

  const sharedHours = roundToTwo(remainingHours / sharedRemainderIds.length);
  for (const participantId of sharedRemainderIds) {
    hoursByUser.set(participantId, roundToTwo((hoursByUser.get(participantId) ?? 0) + sharedHours));
  }

  return hoursByUser;
}

export function buildPayrollPreview(data: SeedData, range: DateRangeValue): PayrollPreview {
  const usersById = getUsersById(data);
  const jobsInRange = getJobsInRange(data, range);
  const completedJobs = jobsInRange.filter((job) => job.status === "Completed");
  const activeUserIds = new Set<string>();
  const bonusByUser = new Map<string, number>();
  const hoursByUser = new Map<string, number>();

  for (const job of jobsInRange) {
    const hoursForJob = getHoursByUserForJob(job, data);
    for (const [userId, hoursWorked] of hoursForJob.entries()) {
      activeUserIds.add(userId);
      hoursByUser.set(userId, roundToTwo((hoursByUser.get(userId) ?? 0) + hoursWorked));
    }
  }

  for (const job of completedJobs) {
    const participantIds = getParticipantIds(job, data);
    if (participantIds.length === 0) {
      continue;
    }

    const splitAmount = roundToTwo(getPerformancePool(job, data) / participantIds.length);
    for (const participantId of participantIds) {
      activeUserIds.add(participantId);
      bonusByUser.set(participantId, roundToTwo((bonusByUser.get(participantId) ?? 0) + splitAmount));
    }
  }

  const computedRows: PayrollComputedRow[] = Array.from(activeUserIds)
    .map((userId) => usersById.get(userId))
    .filter((user): user is NonNullable<typeof user> => Boolean(user))
    .filter((user) => user.role !== "Admin")
    .map((user) => {
      const totalHours = roundToTwo(hoursByUser.get(user.id) ?? 0);
      const normalHours = roundToTwo(Math.min(totalHours, 40));
      const overtimeHours = roundToTwo(Math.max(totalHours - 40, 0));
      const hourlyPay = roundToTwo(normalHours * user.baseHourlyRate);
      const overtimePay = roundToTwo(overtimeHours * user.baseHourlyRate * 1.5);
      const performanceBonus = roundToTwo(bonusByUser.get(user.id) ?? 0);

      return {
        userId: user.id,
        name: user.name,
        totalHours,
        normalHours,
        overtimeHours,
        hourlyPay,
        overtimePay,
        performanceBonus,
        csvRow: {
          Name: user.name,
          "EE Code": "",
          "Earning Code": "",
          "Hours or Amount": formatPayrollNumber(performanceBonus),
          "Normal Hours": formatPayrollNumber(normalHours),
          "Hourly Pay": formatPayrollNumber(hourlyPay),
          "OT Hours": formatPayrollNumber(overtimeHours),
          "OT Pay": formatPayrollNumber(overtimePay),
        },
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));

  return {
    filename: `performance-pay-${range.from}-to-${range.to}.csv`,
    generatedAt: new Date().toISOString(),
    range,
    rows: computedRows.map((row) => row.csvRow),
    computedRows,
    summary: {
      userCount: computedRows.length,
      totalBonus: roundToTwo(sum(computedRows.map((row) => row.performanceBonus))),
      totalHours: roundToTwo(sum(computedRows.map((row) => row.totalHours))),
      totalNormalHours: roundToTwo(sum(computedRows.map((row) => row.normalHours))),
      totalOvertimeHours: roundToTwo(sum(computedRows.map((row) => row.overtimeHours))),
      totalHourlyPay: roundToTwo(sum(computedRows.map((row) => row.hourlyPay))),
      totalOvertimePay: roundToTwo(sum(computedRows.map((row) => row.overtimePay))),
    },
  };
}

export function buildPayrollCsvString(rows: PayrollCsvRow[]) {
  return Papa.unparse(rows, {
    columns: PAYROLL_CSV_HEADERS,
  });
}

export function parsePayrollRange(input: {
  from?: string | null;
  to?: string | null;
  range?: string | null;
}): DateRangeValue | null {
  if (input.from && input.to) {
    return {
      from: input.from,
      to: input.to,
    };
  }

  if (!input.range) {
    return null;
  }

  const [fromLabel, toLabel] = input.range.split("-").map((segment) => segment.trim());
  if (!fromLabel || !toLabel) {
    return null;
  }

  const baseYear = new Date().getFullYear();
  const fromDate = parse(fromLabel, "d MMM", new Date(baseYear, 0, 1));
  let toDate = parse(toLabel, "d MMM", new Date(baseYear, 0, 1));

  if (!isValid(fromDate) || !isValid(toDate)) {
    return null;
  }

  if (toDate < fromDate) {
    toDate = addYears(toDate, 1);
  }

  return {
    from: fromDate.toISOString().slice(0, 10),
    to: toDate.toISOString().slice(0, 10),
  };
}
