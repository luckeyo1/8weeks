"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { GROUP_DESCRIPTION_MAX, GROUP_NAME_MAX } from "@/lib/groups";
import { createGroup, updateGroup } from "./actions";

/** 기도방 만들기 / (방장) 이름·소개 바꾸기 */
export function GroupForm({
  mode,
  groupId,
  initial,
  onDone,
}: {
  mode: "create" | "edit";
  groupId?: string;
  initial?: { name: string; description: string | null };
  onDone?: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("기도방 이름을 입력해 주세요.");
      return;
    }
    setError(null);
    startTransition(async () => {
      if (mode === "create") {
        const res = await createGroup({ name, description });
        if (!res.ok) {
          toast.show(res.message, "error");
          return;
        }
        track("group_created");
        router.replace(`/groups/${res.data.groupId}?created=1`);
        router.refresh();
      } else if (groupId) {
        const res = await updateGroup(groupId, { name, description });
        if (!res.ok) {
          toast.show(res.message, "error");
          return;
        }
        toast.show("기도방 정보를 바꿨어요.");
        router.refresh();
        onDone?.();
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Input
        label="기도방 이름"
        placeholder="예: 사랑 목장, 청년부 3셀"
        value={name}
        maxLength={GROUP_NAME_MAX}
        onChange={(e) => setName(e.target.value)}
        error={error ?? undefined}
      />
      <Textarea
        label="소개 (선택)"
        placeholder="예: 매주 목요일 저녁에 만나는 목장이에요."
        value={description}
        maxLength={GROUP_DESCRIPTION_MAX}
        rows={3}
        onChange={(e) => setDescription(e.target.value)}
      />
      <Button type="submit" size="lg" fullWidth loading={pending}>
        {mode === "create" ? "기도방 만들기" : "저장"}
      </Button>
    </form>
  );
}
