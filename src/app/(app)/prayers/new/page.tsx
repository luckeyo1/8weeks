import type { Metadata } from "next";
import { requireProfile } from "@/features/auth/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { CreatePrayerForm } from "@/features/prayer/CreatePrayerForm";
import { requireGroupMember } from "@/services/groups";

export const metadata: Metadata = {
  title: "기도제목 만들기",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** 기도제목 만들기. ?group=<id> 면 그 기도방에 올린다(방 사람만, 열린 방만). */
export default async function NewPrayerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const profile = await requireProfile();
  const sp = await searchParams;
  const groupId = typeof sp.group === "string" ? sp.group : null;

  let group: { id: string; name: string } | null = null;
  if (groupId) {
    try {
      const { group: g } = await requireGroupMember(groupId, profile.id);
      if (g.status === "ACTIVE") group = { id: g.id, name: g.name };
    } catch {
      group = null; // 방 사람이 아니거나 기능 준비 전이면 개인 기도제목으로
    }
  }

  return (
    <div>
      <PageHeader title="기도제목 만들기" backHref={group ? `/groups/${group.id}` : "/home"} />
      <div className="pt-4">
        <CreatePrayerForm group={group} />
      </div>
    </div>
  );
}
