import {
  addDays,
  endOfWeek,
  isWithinInterval,
  parseISO,
  startOfWeek,
} from "date-fns";
import { defaultWeekRange, seedData } from "@/lib/mock-data";
import type {
  AppUser,
  Classification,
  CrewPortalSummary,
  DashboardMetric,
  DateRangeValue,
  ForemanRow,
  Job,
  JobBreakdown,
  SeedData,
} from "@/lib/types";

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

export function isDateInRange(date: string, range: DateRangeValue) {
  return isWithinInterval(parseISO(date), {
    start: parseISO(range.from),
    end: parseISO(range.to),
  });
}

export function getCurrentSeedWeekRange(data: SeedData = seedData): DateRangeValue {
  const orderedDates = data.jobs.map((job) => parseISO(job.date)).sort((a, b) => a.getTime() - b.getTime());
  const latestDate = orderedDates.at(-1);

  if (!latestDate) {
    return defaultWeekRange;
  }

  return {
    from: startOfWeek(latestDate, { weekStartsOn: 1 }).toISOString().slice(0, 10),
    to: endOfWeek(latestDate, { weekStartsOn: 1 }).toISOString().slice(0, 10),
  };
}

export function getUsersById(users: AppUser[]) {
  return Object.fromEntries(users.map((user) => [user.id, user]));
}

export function getClassificationsById(classifications: Classification[]) {
  return Object.fromEntries(classifications.map((classification) => [classification.id, classification]));
}

export function getJobsInRange(data: SeedData, range: DateRangeValue) {
  return data.jobs.filter((job) => isDateInRange(job.date, range));
}

export function getJobBreakdown(job: Job, data: SeedData): JobBreakdown {
  const usersById = getUsersById(data.users);
  const classificationsById = getClassificationsById(data.classifications);
  const workerIds = data.jobWorkers.filter((worker) => worker.jobId === job.id).map((worker) => worker.userId);
  const participantIds = Array.from(new Set([job.foremanId, ...workerIds]));
  const classifications = data.jobClassifications
    .filter((item) => item.jobId === job.id)
    .map((item) => classificationsById[item.classificationId])
    .filter(Boolean);

  const classificationTotal = sum(
    classifications.map((classification) =>
      classification.type === "Percentage"
        ? (job.totalCollectedRevenue * classification.rate) / 100
        : classification.rate,
    ),
  );
  const performancePool = Math.max(classificationTotal - job.deductions, 0);
  const splitAmount = participantIds.length > 0 ? performancePool / participantIds.length : 0;

  return {
    job,
    foreman: usersById[job.foremanId],
    workers: workerIds.map((workerId) => usersById[workerId]).filter(Boolean),
    participantIds,
    classifications,
    classificationTotal,
    performancePool,
    splitAmount,
  };
}

export function getJobBreakdowns(jobs: Job[], data: SeedData) {
  return jobs.map((job) => getJobBreakdown(job, data));
}

export function getDashboardMetrics(data: SeedData, range: DateRangeValue): DashboardMetric[] {
  const jobsInRange = getJobsInRange(data, range);
  const completedJobs = jobsInRange.filter((job) => job.status === "Completed");
  const completedBreakdowns = getJobBreakdowns(completedJobs, data);
  const potentialJobs = jobsInRange.filter((job) => job.status !== "Not Completed");
  const allBreakdowns = getJobBreakdowns(potentialJobs, data);

  const totalRevenue = sum(completedJobs.map((job) => job.totalCollectedRevenue));
  const laborUsed = sum(completedJobs.map((job) => job.laborHours));
  const totalBudget = sum(completedJobs.map((job) => job.budget));
  const revenuePerHour = laborUsed > 0 ? totalRevenue / laborUsed : 0;
  const nonRevenuePay = sum(completedJobs.map((job) => job.nonRevenuePay));
  const performancePay = sum(completedBreakdowns.map((breakdown) => breakdown.performancePool));
  const potentialBonus = sum(allBreakdowns.map((breakdown) => breakdown.performancePool));
  const budgetRate = totalRevenue > 0 ? (totalBudget / totalRevenue) * 100 : 0;

  return [
    {
      label: "Total Revenue",
      value: totalRevenue,
      format: "currency",
      detail: `${completedJobs.length} completed jobs`,
    },
    {
      label: "Revenue / Hr",
      value: revenuePerHour,
      format: "currency",
      detail: `${laborUsed.toFixed(1)} labor hours tracked`,
    },
    {
      label: "Non-Revenue Pay",
      value: nonRevenuePay,
      format: "currency",
      detail: "Training, callbacks, and unbilled labor",
    },
    {
      label: "Budget Rate",
      value: budgetRate,
      format: "percent",
      detail: `${totalBudget.toFixed(0)} labor budget consumed`,
    },
    {
      label: "Labor Used",
      value: laborUsed,
      format: "number",
      detail: "Crew hours logged against jobs",
    },
    {
      label: "Performance Pay",
      value: performancePay,
      format: "currency",
      detail: "Completed-job bonus pool",
    },
    {
      label: "Potential Bonus",
      value: potentialBonus,
      format: "currency",
      detail: "Includes pending jobs in range",
    },
  ];
}

export function getForemanRows(data: SeedData, range: DateRangeValue): ForemanRow[] {
  return data.users
    .filter((user) => user.role === "Foreman")
    .map((foreman) => {
      const allJobs = getJobsInRange(data, range).filter((job) => job.foremanId === foreman.id);
      const completedJobs = allJobs.filter((job) => job.status === "Completed");
      const potentialJobs = allJobs.filter((job) => job.status !== "Not Completed");
      const completedBreakdowns = getJobBreakdowns(completedJobs, data);
      const allBreakdowns = getJobBreakdowns(potentialJobs, data);
      const revenue = sum(completedJobs.map((job) => job.totalCollectedRevenue));
      const laborHours = sum(completedJobs.map((job) => job.laborHours));
      const budgetRate = revenue > 0 ? (sum(completedJobs.map((job) => job.budget)) / revenue) * 100 : 0;

      return {
        foreman,
        jobsCount: completedJobs.length,
        revenue,
        laborHours,
        revenuePerHour: laborHours > 0 ? revenue / laborHours : 0,
        budgetRate,
        performancePay: sum(completedBreakdowns.map((breakdown) => breakdown.splitAmount)),
        potentialBonus: sum(allBreakdowns.map((breakdown) => breakdown.splitAmount)),
        nonRevenuePay: sum(completedJobs.map((job) => job.nonRevenuePay)),
      };
    })
    .sort((left, right) => right.performancePay - left.performancePay);
}

export function getParticipantJobsForUser(data: SeedData, userId: string, range: DateRangeValue) {
  const jobsInRange = getJobsInRange(data, range);

  return jobsInRange.filter((job) => {
    if (job.foremanId === userId) {
      return true;
    }

    return data.jobWorkers.some((worker) => worker.jobId === job.id && worker.userId === userId);
  });
}

export function getCrewPortalSummary(data: SeedData, magicLinkHash: string): CrewPortalSummary | null {
  const user = data.users.find((candidate) => candidate.magicLinkHash === magicLinkHash);

  if (!user) {
    return null;
  }

  const weekRange = getCurrentSeedWeekRange(data);
  const completedJobs = getParticipantJobsForUser(data, user.id, weekRange).filter((job) => job.status === "Completed");
  const assignedJobs = getJobBreakdowns(completedJobs, data);
  const laborHours = sum(completedJobs.map((job) => job.laborHours));
  const totalRevenue = sum(completedJobs.map((job) => job.totalCollectedRevenue));

  return {
    user,
    weekRange,
    assignedJobs,
    potentialBonus: sum(
      assignedJobs
        .filter((breakdown) => breakdown.participantIds.includes(user.id))
        .map((breakdown) => breakdown.splitAmount),
    ),
    revenuePerHour: laborHours > 0 ? totalRevenue / laborHours : 0,
  };
}

export function getPreviousWeekRange(range: DateRangeValue): DateRangeValue {
  const start = parseISO(range.from);

  return {
    from: addDays(start, -7).toISOString().slice(0, 10),
    to: addDays(start, -1).toISOString().slice(0, 10),
  };
}
