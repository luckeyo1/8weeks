import type { Metadata } from "next";
import { requireProfile } from "@/features/auth/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { CreatePrayerForm } from "@/features/prayer/CreatePrayerForm";
import { getMyGroups } from "@/services/groups";

export const metadata: Metadata = {
  title: "기도제목 만들기",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * 기도제목 만들기. 내 기도방이 있으면 "어디에 나눌까요?"로 개인 / 기도방을 고른다.
 * ?group=<id> 가 내 (열린) 기도방이면 그 방을 미리 고른다 — 방 안의 "기도제목 올리기".
 */
export default async function NewPrayerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const profile = await requireProfile();
  const [sp, myGroups] = await Promise.all([searchParams, getMyGroups(profile.id)]);
  const groups = (myGroups ?? []).map((g) => ({ id: g.groupId, name: g.name }));
  const requested = typeof sp.group === "string" ? sp.group : null;
  const initialGroupId = requested && groups.some((g) => g.id === requested) ? requested : null;

  return (
    <div>
      {/* 하단 탭에서 바로 왔으면 탭 첫 화면이라 뒤로 가기 없음, 방에서 왔으면 그 방으로 */}
      <PageHeader
        title="기도제목 만들기"
        backHref={initialGroupId ? `/groups/${initialGroupId}` : undefined}
      />
      <div className="pt-4">
        <CreatePrayerForm groups={groups} initialGroupId={initialGroupId} />
      </div>
    </div>
  );
}
