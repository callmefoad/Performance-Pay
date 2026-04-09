import { clsx, type ClassValue } from "clsx";
import { format, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function formatPercent(value: number) {
  return `${formatNumber(value)}%`;
}

export function formatDateLabel(value: string) {
  return format(parseISO(value), "dd MMM");
}

export function formatDateTimeLabel(value: string) {
  return format(parseISO(value), "MMM d, yyyy");
}

export function generateMagicLinkHash() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().replaceAll("-", "").slice(0, 24);
  }

  return Math.random().toString(36).slice(2, 26);
}
