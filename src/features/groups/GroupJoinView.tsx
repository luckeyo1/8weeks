"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { KakaoLoginButton } from "@/features/auth/KakaoLoginButton";
import { track } from "@/lib/analytics";
import type { GroupInvitePreview } from "@/types/domain";
import { joinGroup } from "./actions";

/**
 * 기도방 초대 화면. 들어오기 전에는 방 이름·방장·인원만 보여 준다(방 사람 이름·기도제목은 들어온 뒤에).
 */
export function GroupJoinView({
  preview,
  isAuthed,
  kakaoEnabled,
}: {
  preview: GroupInvitePreview;
  isAuthed: boolean;
  kakaoEnabled: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const returnPath = `/g/${preview.token}`;
  const returnTo = encodeURIComponent(returnPath);

  function join() {
    startTransition(async () => {
      const res = await joinGroup(preview.token);
      if (res.ok) {
        track("group_joined");
        toast.show(`'${preview.name}' 기도방에 들어왔어요.`);
        router.replace(`/groups/${res.data.groupId}`);
        router.refresh();
      } else if (res.code === "UNAUTHENTICATED") {
        router.push(`/signup?returnUrl=${returnTo}`);
      } else {
        toast.show(res.message, "error");
      }
    });
  }

  const closed = preview.status !== "ACTIVE";
  const blocked =
    closed || preview.relation === "REMOVED" || (preview.full && preview.relation !== "MEMBER");

  return (
    <div className="flex flex-1 flex-col gap-6 px-5 py-10">
      <div className="flex flex-col gap-2 text-center">
        <p className="text-sm text-ink-soft">{preview.leaderName}님이 초대했어요</p>
        <h1 className="text-2xl font-bold text-ink">{preview.name}</h1>
        <p className="text-sm text-ink-soft">기도방 · {preview.memberCount}명</p>
      </div>

      <div className="card flex flex-col gap-2 p-5 text-sm leading-relaxed text-ink">
        <p>🙏 들어온 사람은 각자 기도제목을 올리고, 서로의 기도제목을 매일 함께 품어요.</p>
        <p>🔒 기도제목은 이 방 사람들에게만 보여요. 들어오기 전에는 방 안을 볼 수 없어요.</p>
      </div>

      {closed ? (
        <p className="text-center text-sm text-ink-soft">닫힌 기도방이라 들어갈 수 없어요.</p>
      ) : preview.relation === "REMOVED" ? (
        <p className="text-center text-sm text-ink-soft">방장이 내보낸 기도방이라 다시 들어갈 수 없어요.</p>
      ) : preview.relation === "MEMBER" && preview.groupId ? (
        <Link href={`/groups/${preview.groupId}`}>
          <Button size="lg" fullWidth>
            이미 들어와 있어요 · 기도방으로
          </Button>
        </Link>
      ) : blocked ? (
        <p className="text-center text-sm text-ink-soft">기도방 인원이 가득 찼어요.</p>
      ) : isAuthed ? (
        <Button size="lg" fullWidth loading={pending} onClick={join}>
          기도방 들어가기
        </Button>
      ) : (
        <div className="flex flex-col gap-2">
          {kakaoEnabled && <KakaoLoginButton returnUrl={returnPath} />}
          <Link href={`/signup?returnUrl=${returnTo}`}>
            <Button size="lg" fullWidth variant={kakaoEnabled ? "secondary" : "primary"}>
              가입하고 들어가기
            </Button>
          </Link>
          <Link
            href={`/login?returnUrl=${returnTo}`}
            className="py-2 text-center text-sm text-ink-soft underline-offset-2 hover:underline"
          >
            이미 계정이 있어요 · 로그인
          </Link>
        </div>
      )}
    </div>
  );
}
