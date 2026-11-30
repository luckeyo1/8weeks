import type { Metadata } from "next";
import { requireProfile } from "@/features/auth/service";
import { PageHeader } from "@/components/ui/PageHeader";
import { GroupForm } from "@/features/groups/GroupForm";

export const metadata: Metadata = {
  title: "기도방 만들기",
  robots: { index: false, follow: false },
};

export default async function NewGroupPage() {
  await requireProfile();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="기도방 만들기" backHref="/groups" />
      <p className="text-sm leading-relaxed text-ink-soft">
        만든 뒤 초대 링크를 목장·셀 단톡방에 보내면, 들어온 사람 모두가 각자 기도제목을 올리고 서로 함께
        기도해요.
      </p>
      <GroupForm mode="create" />
    </div>
  );
}
