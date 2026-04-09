export type UserRole = "Admin" | "Foreman" | "Worker" | "Sales";
export type ClassificationType = "Percentage" | "Flat Item" | "Item";
export type JobStatus = "Completed" | "Pending" | "Not Completed";

export type DateRangeValue = {
  from: string;
  to: string;
};

export type AppUser = {
  id: string;
  name: string;
  role: UserRole;
  baseHourlyRate: number;
  magicLinkHash: string;
  eeCode: string;
  createdAt: string;
};

export type Classification = {
  id: string;
  title: string;
  type: ClassificationType;
  rate: number;
  createdAt: string;
};

export type Job = {
  id: string;
  housecallProId?: string;
  title: string;
  foremanId: string;
  date: string;
  totalCollectedRevenue: number;
  budget: number;
  status: JobStatus;
  deductions: number;
  laborHours: number;
  nonRevenuePay: number;
  foremanHoursWorked?: number | null;
  createdAt: string;
};

export type JobWorker = {
  jobId: string;
  userId: string;
  hoursWorked?: number | null;
  createdAt?: string;
};

export type JobClassification = {
  jobId: string;
  classificationId: string;
};

export type SeedData = {
  users: AppUser[];
  classifications: Classification[];
  jobs: Job[];
  jobWorkers: JobWorker[];
  jobClassifications: JobClassification[];
};

export type JobBreakdown = {
  job: Job;
  foreman: AppUser;
  workers: AppUser[];
  participantIds: string[];
  classifications: Classification[];
  classificationTotal: number;
  performancePool: number;
  splitAmount: number;
};

export type DashboardMetric = {
  label: string;
  value: number;
  format: "currency" | "number" | "percent";
  detail: string;
};

export type ForemanRow = {
  foreman: AppUser;
  jobsCount: number;
  revenue: number;
  laborHours: number;
  revenuePerHour: number;
  budgetRate: number;
  performancePay: number;
  potentialBonus: number;
  nonRevenuePay: number;
};

export type PayrollCsvRow = {
  Name: string;
  "EE Code": string;
  "Earning Code": string;
  "Hours or Amount": string;
  "Normal Hours": string;
  "Hourly Pay": string;
  "OT Hours": string;
  "OT Pay": string;
};

export type PayrollComputedRow = {
  userId: string;
  name: string;
  performanceBonus: number;
  totalHours: number;
  normalHours: number;
  hourlyPay: number;
  overtimeHours: number;
  overtimePay: number;
  csvRow: PayrollCsvRow;
};

export type PayrollPreview = {
  filename: string;
  generatedAt: string;
  range: DateRangeValue;
  rows: PayrollCsvRow[];
  computedRows: PayrollComputedRow[];
  summary: {
    userCount: number;
    totalBonus: number;
    totalHours: number;
    totalNormalHours: number;
    totalOvertimeHours: number;
    totalHourlyPay: number;
    totalOvertimePay: number;
  };
};

export type CrewPortalSummary = {
  user: AppUser;
  weekRange: DateRangeValue;
  assignedJobs: JobBreakdown[];
  potentialBonus: number;
  revenuePerHour: number;
};

export type ImportedCsvJob = {
  title: string;
  date: string;
  revenue: number;
  techs: string[];
  housecallProId?: string;
};
