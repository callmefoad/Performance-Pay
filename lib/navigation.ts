import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  ClipboardList,
  FileDown,
  LayoutGrid,
  Users,
} from "lucide-react";

export const navItems: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/users", label: "Users", icon: Users },
  { href: "/classifications", label: "Classifications", icon: BarChart3 },
  { href: "/jobs", label: "Jobs", icon: ClipboardList },
  { href: "/payroll", label: "Payroll CSV", icon: FileDown },
];
