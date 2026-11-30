"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import type { GroupRoom } from "@/types/domain";
import { GroupForm } from "./GroupForm";
import { closeGroup, leaveGroup, reissueGroupInvite, removeGroupMember } from "./actions";

type Confirm =
  | { kind: "leave" }
  | { kind: "close" }
  | { kind: "reissue" }
  | { kind: "remove"; userId: string; name: string };

const CONFIRM_COPY: Record<Confirm["kind"], { title: string; body: string; action: string }> = {
  leave: {
    title: "기도방에서 나갈까요?",
    body: "이 방 기도제목에 함께 기도하는 것이 끝나고, 내가 올린 기도제목도 방에서 내려가요. 초대 링크로 다시 들어올 수 있어요.",
    action: "나가기",
  },
  close: {
    title: "기도방을 닫을까요?",
    body: "새로 들어오거나 기도제목을 올릴 수 없게 돼요. 이미 올린 기도제목은 기간이 끝날 때까지 계속 함께 기도해요.",
    action: "기도방 닫기",
  },
  reissue: {
    title: "초대 링크를 새로 만들까요?",
    body: "지금까지 보낸 링크로는 더 이상 들어올 수 없어요. 이미 방에 있는 사람은 그대로예요.",
    action: "새로 만들기",
  },
  remove: {
    title: "",
    body: "이 방 기도제목에 함께 기도하는 것이 끝나고, 그분이 올린 기도제목도 방에서 내려가요. 같은 링크로 다시 들어올 수 없어요.",
    action: "내보내기",
  },
};

/** 방장: 이름 바꾸기·링크 새로 만들기·사람 내보내기·방 닫기 / 방 사람: 나가기 */
export function GroupManage({ room }: { room: GroupRoom }) {
  const router = useRouter();
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [pending, startTransition] = useTransition();
  const leader = room.myRole === "LEADER";
  const others = room.members.filter((m) => !m.isMe);

  function run() {
    if (!confirm) return;
    startTransition(async () => {
      const res =
        confirm.kind === "leave"
          ? await leaveGroup(room.groupId)
          : confirm.kind === "close"
            ? await closeGroup(room.groupId)
            : confirm.kind === "reissue"
              ? await reissueGroupInvite(room.groupId)
              : await removeGroupMember(room.groupId, confirm.userId);
      if (!res.ok) {
        toast.show(res.message, "error");
        return;
      }
      const kind = confirm.kind;
      setConfirm(null);
      if (kind === "leave" || kind === "close") {
        toast.show(kind === "leave" ? "기도방에서 나왔어요." : "기도방을 닫았어요.");
        router.replace("/groups");
      } else {
        toast.show(kind === "reissue" ? "초대 링크를 새로 만들었어요." : "내보냈어요.");
      }
      router.refresh();
    });
  }

  const copy = confirm ? CONFIRM_COPY[confirm.kind] : null;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="group-manage-heading">
      <h2 id="group-manage-heading" className="text-[15px] font-semibold text-ink">
        {leader ? "기도방 관리" : "기도방"}
      </h2>
      <div className="card flex flex-col divide-y divide-line">
        {leader ? (
          <>
            <ManageRow label="이름·소개 바꾸기" onClick={() => setEditOpen(true)} />
            <ManageRow label="초대 링크 새로 만들기" onClick={() => setConfirm({ kind: "reissue" })} />
            {others.length > 0 && (
              <div className="flex flex-col gap-2 px-4 py-3">
                <p className="text-sm text-ink">사람 내보내기</p>
                <ul className="flex flex-col gap-1">
                  {others.map((m) => (
                    <li key={m.userId} className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm text-ink-soft">{m.nickname ?? "이름 없음"}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirm({ kind: "remove", userId: m.userId, name: m.nickname ?? "이 분" })
                        }
                        className="min-h-[36px] shrink-0 rounded-pill px-3 text-[13px] text-red-600 hover:bg-red-50"
                      >
                        내보내기
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ManageRow label="기도방 닫기" danger onClick={() => setConfirm({ kind: "close" })} />
          </>
        ) : (
          <ManageRow label="기도방 나가기" danger onClick={() => setConfirm({ kind: "leave" })} />
        )}
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="기도방 이름·소개">
        <div className="flex flex-col gap-4 px-5 pb-6 pt-5">
          <div className="mx-auto h-1 w-10 rounded-full bg-line" aria-hidden />
          <h2 className="text-base font-semibold text-ink">기도방 이름·소개</h2>
          <GroupForm
            mode="edit"
            groupId={room.groupId}
            initial={{ name: room.name, description: room.description }}
            onDone={() => setEditOpen(false)}
          />
        </div>
      </Modal>

      <Modal open={confirm !== null} onClose={() => setConfirm(null)} title={copy?.title || "확인"}>
        {confirm && copy && (
          <div className="flex flex-col gap-4 px-5 pb-6 pt-5">
            <div className="mx-auto h-1 w-10 rounded-full bg-line" aria-hidden />
            <h2 className="text-base font-semibold text-ink">
              {confirm.kind === "remove" ? `${confirm.name}님을 내보낼까요?` : copy.title}
            </h2>
            <p className="text-sm leading-relaxed text-ink-soft">{copy.body}</p>
            <div className="flex flex-col gap-2">
              <Button
                variant={confirm.kind === "reissue" ? "primary" : "danger"}
                size="lg"
                fullWidth
                loading={pending}
                onClick={run}
              >
                {copy.action}
              </Button>
              <Button variant="ghost" size="lg" fullWidth onClick={() => setConfirm(null)}>
                취소
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

function ManageRow({
  label,
  onClick,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "flex min-h-[52px] items-center justify-between px-4 text-left text-sm hover:bg-canvas " +
        (danger ? "text-red-600" : "text-ink")
      }
    >
      {label}
      <span aria-hidden className="text-ink-soft">
        ›
      </span>
    </button>
  );
}
