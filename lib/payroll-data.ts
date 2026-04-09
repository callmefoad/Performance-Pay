import { seedData } from "@/lib/mock-data";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { DateRangeValue, SeedData } from "@/lib/types";

type DbUser = {
  id: string;
  name: string;
  role: string;
  base_hourly_rate: number | string | null;
  magic_link_hash: string | null;
  created_at: string | null;
};

type DbClassification = {
  id: string;
  title: string;
  type: string;
  rate: number | string | null;
  created_at: string | null;
};

type DbJob = {
  id: string;
  housecall_pro_id?: string | null;
  title: string;
  foreman_id: string;
  date: string;
  total_collected_revenue?: number | string | null;
  budget?: number | string | null;
  status?: string | null;
  deductions?: number | string | null;
  labor_hours?: number | string | null;
  non_revenue_pay?: number | string | null;
  foreman_hours_worked?: number | string | null;
  created_at?: string | null;
};

type DbJobWorker = {
  job_id: string;
  user_id: string;
  hours_worked?: number | string | null;
  created_at?: string | null;
};

type DbJobClassification = {
  job_id: string;
  classification_id: string;
};

function toNumber(value: number | string | null | undefined) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

export async function getPayrollSourceData(range: DateRangeValue): Promise<SeedData> {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return seedData;
  }

  const [usersResponse, classificationsResponse, jobsResponse] = await Promise.all([
    supabase.from("users").select("*").order("name"),
    supabase.from("classifications").select("*").order("title"),
    supabase
      .from("jobs")
      .select("*")
      .gte("date", range.from)
      .lte("date", range.to)
      .order("date", { ascending: true }),
  ]);

  if (usersResponse.error) {
    throw new Error(`Failed to load users: ${usersResponse.error.message}`);
  }

  if (classificationsResponse.error) {
    throw new Error(`Failed to load classifications: ${classificationsResponse.error.message}`);
  }

  if (jobsResponse.error) {
    throw new Error(`Failed to load jobs: ${jobsResponse.error.message}`);
  }

  const jobs = (jobsResponse.data ?? []) as DbJob[];
  const jobIds = jobs.map((job) => job.id);

  const [jobWorkersResponse, jobClassificationsResponse] =
    jobIds.length > 0
      ? await Promise.all([
          supabase.from("job_workers").select("*").in("job_id", jobIds),
          supabase.from("job_classifications").select("*").in("job_id", jobIds),
        ])
      : [{ data: [], error: null }, { data: [], error: null }];

  if (jobWorkersResponse.error) {
    throw new Error(`Failed to load job workers: ${jobWorkersResponse.error.message}`);
  }

  if (jobClassificationsResponse.error) {
    throw new Error(`Failed to load job classifications: ${jobClassificationsResponse.error.message}`);
  }

  return {
    users: ((usersResponse.data ?? []) as DbUser[]).map((user) => ({
      id: user.id,
      name: user.name,
      role: user.role as "Admin" | "Foreman" | "Worker" | "Sales",
      baseHourlyRate: toNumber(user.base_hourly_rate),
      magicLinkHash: user.magic_link_hash ?? "",
      eeCode: "",
      createdAt: user.created_at ?? new Date().toISOString(),
    })),
    classifications: ((classificationsResponse.data ?? []) as DbClassification[]).map((classification) => ({
      id: classification.id,
      title: classification.title,
      type: classification.type as "Percentage" | "Flat Item" | "Item",
      rate: toNumber(classification.rate),
      createdAt: classification.created_at ?? new Date().toISOString(),
    })),
    jobs: jobs.map((job) => ({
      id: job.id,
      housecallProId: job.housecall_pro_id ?? undefined,
      title: job.title,
      foremanId: job.foreman_id,
      date: job.date,
      totalCollectedRevenue: toNumber(job.total_collected_revenue),
      budget: toNumber(job.budget),
      status: (job.status as "Completed" | "Pending" | "Not Completed") ?? "Pending",
      deductions: toNumber(job.deductions),
      laborHours: toNumber(job.labor_hours),
      nonRevenuePay: toNumber(job.non_revenue_pay),
      foremanHoursWorked:
        job.foreman_hours_worked === null || job.foreman_hours_worked === undefined
          ? null
          : toNumber(job.foreman_hours_worked),
      createdAt: job.created_at ?? new Date().toISOString(),
    })),
    jobWorkers: ((jobWorkersResponse.data ?? []) as DbJobWorker[]).map((jobWorker) => ({
      jobId: jobWorker.job_id,
      userId: jobWorker.user_id,
      hoursWorked:
        jobWorker.hours_worked === null || jobWorker.hours_worked === undefined
          ? null
          : toNumber(jobWorker.hours_worked),
      createdAt: jobWorker.created_at ?? undefined,
    })),
    jobClassifications: ((jobClassificationsResponse.data ?? []) as DbJobClassification[]).map(
      (jobClassification) => ({
        jobId: jobClassification.job_id,
        classificationId: jobClassification.classification_id,
      }),
    ),
  };
}
