import type { ReactNode } from "react";

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
};

export function SectionHeader({ eyebrow, title, description, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-4">
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-[var(--accent-strong)]">{eyebrow}</p>
        ) : null}
        <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-slate-950 sm:mt-2 sm:text-3xl md:text-4xl">
          {title}
        </h1>
        <p className="mt-2 hidden max-w-2xl text-[13px] leading-5 text-slate-500 sm:block sm:text-base sm:leading-6">
          {description}
        </p>
      </div>
      {action ? (
        <div className="w-full shrink-0 md:w-auto [&>*]:w-full sm:[&>*]:w-auto">{action}</div>
      ) : null}
    </div>
  );
}
