import Link from "next/link";
import { cn } from "@/lib/cn";

/** 기도방에 올린 기도제목 표시 — 누르면 그 기도방으로 */
export function GroupChip({
  group,
  className,
}: {
  group: { id: string; name: string };
  className?: string;
}) {
  return (
    <Link
      href={`/groups/${group.id}`}
      aria-label={`${group.name} 기도방`}
      className={cn(
        "inline-flex max-w-[60%] shrink-0 items-center truncate rounded-pill border border-line px-2 py-0.5 text-[11px] text-ink-soft hover:border-primary/40",
        className,
      )}
    >
      {group.name}
    </Link>
  );
}
