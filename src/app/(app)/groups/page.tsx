import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/features/auth/service";
import { getMyGroups } from "@/services/groups";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "기도방",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** 내 기도방 목록 — 목장·셀처럼 함께 모이는 사람들과 서로의 기도제목을 품는 곳 */
export default async function GroupsPage() {
  const profile = await requireProfile();
  const groups = await getMyGroups(profile.id);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="기도방"
        backHref="/home"
        right={
          groups !== null ? (
            <Link
              href="/groups/new"
              className="inline-flex min-h-[40px] items-center rounded-pill bg-primary px-4 text-[14px] font-semibold text-white hover:bg-primary-hover"
            >
              만들기
            </Link>
          ) : undefined
        }
      />
      {groups === null ? (
        <EmptyState title="기도방을 준비하고 있어요." description="잠시 후 다시 확인해 주세요." />
      ) : groups.length === 0 ? (
        <EmptyState
          title="아직 들어간 기도방이 없어요."
          description="목장·셀처럼 함께 모이는 사람들과 기도방을 만들면, 서로의 기도제목을 한곳에서 함께 품을 수 있어요. 초대 링크를 받았다면 링크를 눌러 들어오세요."
          action={
            <Link href="/groups/new">
              <Button>기도방 만들기</Button>
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {groups.map((g) => (
            <li key={g.groupId}>
              <Link
                href={`/groups/${g.groupId}`}
                className="card flex items-center gap-3 p-4 transition-colors hover:border-primary/40"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[16px] font-semibold text-ink">{g.name}</span>
                    {g.myRole === "LEADER" && (
                      <span className="shrink-0 rounded-pill bg-primary-soft px-1.5 text-[11px] font-medium text-primary">
                        방장
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-ink-soft">
                    {g.memberCount}명 · 함께 기도할 제목 {g.activePrayerCount}개
                  </span>
                </span>
                <span aria-hidden className="text-ink-soft">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
