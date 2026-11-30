"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { QRModal } from "@/features/prayer/QRModal";
import { groupInviteText } from "@/lib/groups";

/** 기도방 초대: 카카오톡 등 공유 시트 / 메시지 복사 / QR (모임 자리에서 바로) */
export function GroupInvite({
  inviteUrl,
  groupName,
  leaderName,
}: {
  inviteUrl: string;
  groupName: string;
  leaderName: string;
}) {
  const toast = useToast();
  const [qrOpen, setQrOpen] = useState(false);
  const text = groupInviteText(groupName, leaderName);

  async function copy(reason: "button" | "fallback") {
    try {
      await navigator.clipboard.writeText(`${text}\n${inviteUrl}`);
      toast.show(
        reason === "fallback"
          ? "초대 메시지를 복사했어요. 카카오톡 방에 붙여 넣어 보내 보세요."
          : "초대 메시지를 복사했어요.",
      );
    } catch {
      toast.show("복사에 실패했어요. QR을 보여주거나 다시 시도해 주세요.", "error");
    }
  }

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `${groupName} 기도방`, text, url: inviteUrl });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await copy("fallback");
  }

  return (
    <div className="flex flex-col gap-2">
      <Button fullWidth onClick={share}>
        기도방에 초대하기
      </Button>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => setQrOpen(true)}>
          QR 보여주기
        </Button>
        <Button variant="secondary" className="flex-1" onClick={() => copy("button")}>
          메시지 복사
        </Button>
      </div>
      <QRModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        shareUrl={inviteUrl}
        title={`${groupName} 기도방`}
      />
    </div>
  );
}
