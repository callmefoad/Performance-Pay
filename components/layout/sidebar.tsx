"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { navItems } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full px-2 pt-2 sm:px-4 sm:pt-4 md:sticky md:top-0 md:h-screen md:w-[264px] md:px-5 md:py-7">
      <div className="rounded-[24px] border border-white/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.8),rgba(255,255,255,0.58))] p-2.5 shadow-[0_20px_48px_rgba(39,71,138,0.08)] backdrop-blur-xl sm:p-4 md:flex md:h-full md:flex-col md:rounded-[32px] md:p-5">
        <div className="flex items-center justify-between gap-4 md:block">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-strong)]">
              Home Services
            </p>
            <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-slate-950 sm:mt-2 sm:text-2xl md:text-[1.8rem]">
              Performance Pay
            </h1>
            <p className="hidden max-w-xs text-[13px] leading-5 text-slate-500 xl:mt-2 xl:block xl:text-sm xl:leading-6">
              Crew performance, jobs, and payroll in one place.
            </p>
          </div>
        </div>

        <nav className="mt-3 grid grid-cols-2 gap-1.5 md:mt-6 md:flex md:flex-1 md:flex-col md:gap-1.5">
          {navItems.map((item, index) => {
            const active = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex min-h-11 items-center gap-2.5 rounded-[18px] border px-3 py-2.5 text-[13px] font-semibold transition md:min-h-[44px] md:gap-3 md:rounded-[20px] md:px-3.5 md:py-2.5 md:text-[13px]",
                  navItems.length % 2 === 1 && index === navItems.length - 1 ? "col-span-2" : "",
                  active
                    ? "border-[rgba(19,117,239,0.28)] bg-[linear-gradient(180deg,#2f8cff,#1375ef)] text-white shadow-[0_16px_28px_rgba(19,117,239,0.2)]"
                    : "border-white/70 bg-white/52 text-slate-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] hover:border-[var(--line)] hover:bg-white/72",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                <ChevronRight
                  className={cn(
                    "ml-auto h-4 w-4 shrink-0 transition md:block",
                    active ? "opacity-100" : "hidden opacity-0 group-hover:opacity-100 md:block",
                  )}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
