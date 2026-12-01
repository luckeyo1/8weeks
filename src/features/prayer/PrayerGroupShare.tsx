"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { GroupChip } from "@/components/GroupChip";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import {
  removePrayerFromGroup,
  sharePrayerToGroup,
} from "@/features/groups/actions";

type GroupOption = { id: string; name: string };

/**
 * 작성자 상세 화면: 이미 만든 기도제목을 기도방에 올리거나 내린다.
 * - 방에 올라가 있으면: 어느 방인지 + "방에서 내리기"
 * - 개인 기도제목이고 진행 중이면: "기도방에도 올리기" (내 방이 없으면 기도방 안내)
 * - 끝난 개인 기도제목이거나 기도방 기능 준비 전(groups=null)이면 아무것도 안 보인다.
 */
export function PrayerGroupShare({
  prayerId,
  group,
  isActive,
  groups,
}: {
  prayerId: string;
  group: GroupOption | null | undefined;
  isActive: boolean;
  /** 내가 속한 기도방. null 이면 기도방 기능 준비 전 */
  groups: GroupOption[] | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState<null | "share" | "remove">(null);
  const [picked, setPicked] = useState<string | null>(groups?.[0]?.id ?? null);

  if (groups === null && !group) return null;

  if (group) {
    return (
      <section className="card flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <GroupChip group={group} className="max-w-full" />
          <p className="text-[15px] font-medium text-ink">
            기도방에 올려져 있어요
          </p>
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">
          방 사람 모두가 함께 기도하고 있어요. 링크로 초대한 분도 그대로
          함께해요.
        </p>
        <button
          type="button"
          onClick={() => setOpen("remove")}
          className="self-start px-0 py-1 text-[13px] text-ink-soft underline-offset-2 transition-colors hover:text-ink hover:underline"
        >
          방에서 내리기
        </button>

        <Sheet
          open={open === "remove"}
          onClose={() => setOpen(null)}
          title={`${group.name} 기도방에서 내릴까요?`}
        >
          <p className="text-sm leading-relaxed text-ink-soft">
            방 사람들은 더 이상 이 기도제목을 볼 수 없어요. 함께한 기록은 남고,
            링크로 따로 초대한 분은 계속 함께해요. 기도제목은 내 개인
            기도제목으로 남아요.
          </p>
          <div className="flex flex-col gap-2">
            <Button
              size="lg"
              fullWidth
              loading={pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await removePrayerFromGroup(prayerId);
                  if (res.ok) {
                    setOpen(null);
                    toast.show("기도방에서 내렸어요.");
                    router.refresh();
                  } else {
                    toast.show(res.message, "error");
                  }
                })
              }
            >
              방에서 내리기
            </Button>
            <Button variant="ghost" fullWidth onClick={() => setOpen(null)}>
              취소
            </Button>
          </div>
        </Sheet>
      </section>
    );
  }

  if (!isActive || !groups) return null;

  if (groups.length === 0) {
    return (
      <p className="text-center text-[13px] leading-relaxed text-ink-soft">
        목장·셀과 함께 기도하고 싶다면{" "}
        <Link
          href="/groups"
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          기도방
        </Link>
        을 만들어 보세요.
      </p>
    );
  }

  const target = groups.find((g) => g.id === picked) ?? null;

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen("share")}>
        기도방에도 올리기
      </Button>

      <Sheet
        open={open === "share"}
        onClose={() => setOpen(null)}
        title="어느 기도방에 올릴까요?"
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">올릴 기도방</legend>
          {groups.map((g) => (
            <label
              key={g.id}
              className={cn(
                "flex min-h-[52px] cursor-pointer items-center gap-3 rounded-card border px-4 text-[15px] transition-colors",
                picked === g.id
                  ? "border-primary bg-primary-soft/40 text-ink"
                  : "border-line bg-surface text-ink hover:border-primary/40",
              )}
            >
              <input
                type="radio"
                name="share-group"
                value={g.id}
                checked={picked === g.id}
                onChange={() => setPicked(g.id)}
                className="h-4 w-4 accent-primary"
              />
              <span className="min-w-0 truncate">{g.name} 기도방</span>
            </label>
          ))}
        </fieldset>
        <p className="text-[13px] leading-relaxed text-ink-soft">
          방 사람 모두가 이 기도제목을 보고 함께 기도하게 돼요. 지금 함께 기도
          중인 분은 그대로예요. 나중에 언제든 방에서 내릴 수 있어요.
        </p>
        <Button
          size="lg"
          fullWidth
          loading={pending}
          disabled={!target}
          onClick={() =>
            target &&
            startTransition(async () => {
              const res = await sharePrayerToGroup(prayerId, target.id);
              if (res.ok) {
                setOpen(null);
                track("prayer_shared_to_group");
                toast.show(`${target.name} 기도방에 올렸어요.`);
                router.refresh();
              } else {
                toast.show(res.message, "error");
              }
            })
          }
        >
          올리기
        </Button>
      </Sheet>
    </>
  );
}

function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="flex flex-col gap-4 px-5 pb-6 pt-5">
        <div className="mx-auto h-1 w-10 rounded-full bg-line" aria-hidden />
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {children}
      </div>
    </Modal>
  );
}
