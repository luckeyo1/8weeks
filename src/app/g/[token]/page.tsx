import type { Metadata } from "next";
import Link from "next/link";
import { getAuthUser } from "@/features/auth/service";
import { isKakaoEnabled } from "@/features/auth/kakao";
import { getGroupInvitePreview } from "@/services/groups";
import { GroupJoinView } from "@/features/groups/GroupJoinView";
import { isValidShareTokenFormat } from "@/lib/token";
import { AppError } from "@/lib/errors";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import type { GroupInvitePreview } from "@/types/domain";

// 초대 페이지는 검색 색인 금지. 미리보기(OG)에도 방 이름을 넣지 않는다(단톡방 밖으로 새지 않게).
export const metadata: Metadata = {
  title: "기도방 초대",
  robots: { index: false, follow: false },
  openGraph: {
    title: "기도방에 초대받았어요",
    description: "서로의 기도제목을 함께 품는 기도방이에요.",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
};

export const dynamic = "force-dynamic";

export default async function GroupInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isValidShareTokenFormat(token)) return <InviteError message="유효하지 않은 기도방 초대예요." />;

  const [user, kakao] = await Promise.all([getAuthUser(), isKakaoEnabled()]);
  let preview: GroupInvitePreview | null = null;
  let message = "기도방 초대를 확인할 수 없어요.";
  try {
    preview = await getGroupInvitePreview(token, user);
    if (!preview) message = "기도방을 준비하고 있어요. 잠시 후 다시 열어 주세요.";
  } catch (e) {
    if (e instanceof AppError) message = e.message;
  }
  if (!preview) return <InviteError message={message} />;

  return (
    <main className="app-shell">
      <GroupJoinView preview={preview} isAuthed={Boolean(user)} kakaoEnabled={kakao} />
    </main>
  );
}

function InviteError({ message }: { message: string }) {
  return (
    <main className="app-shell">
      <div className="px-5 py-16">
        <EmptyState
          title={message}
          description="초대한 분께 새 링크를 받아 주세요."
          action={
            <Link href="/">
              <Button variant="secondary">처음으로</Button>
            </Link>
          }
        />
      </div>
    </main>
  );
}
