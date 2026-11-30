import type { Metadata } from "next";
import Link from "next/link";
import { requireProfile } from "@/features/auth/service";
import { getGroupRoom } from "@/services/groups";
import { AppError } from "@/lib/errors";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { GroupRoomView } from "@/features/groups/GroupRoomView";
import type { GroupRoom } from "@/types/domain";

export const metadata: Metadata = {
  title: "기도방",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function GroupRoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const profile = await requireProfile();

  // 데이터 조회만 try 안에서 하고, 화면은 밖에서 그린다 (react-hooks/error-boundaries)
  let room: GroupRoom | null = null;
  let message = "기도방을 준비하고 있어요.";
  try {
    room = await getGroupRoom(id, profile.id);
  } catch (e) {
    message = e instanceof AppError ? e.message : "기도방을 열 수 없어요.";
  }

  if (!room) {
    return (
      <div>
        <PageHeader backHref="/groups" />
        <EmptyState
          title={message}
          description="초대받은 기도방이라면 초대 링크를 다시 눌러 주세요."
          action={
            <Link href="/groups">
              <Button variant="secondary">기도방 목록</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={room.name} backHref="/groups" />
      <GroupRoomView room={room} justCreated={sp.created === "1"} />
    </div>
  );
}
