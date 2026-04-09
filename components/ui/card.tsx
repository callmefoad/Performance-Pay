import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[20px] border border-white/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.82),rgba(255,255,255,0.68))] p-3 shadow-[0_14px_34px_rgba(39,71,138,0.07)] backdrop-blur-xl sm:rounded-[24px] sm:p-5",
        className,
      )}
      {...props}
    />
  );
}
