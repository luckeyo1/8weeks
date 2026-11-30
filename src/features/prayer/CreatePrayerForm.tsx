"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";
import {
  DURATION_PRESETS,
  MAX_DURATION_DAYS,
  MIN_DURATION_DAYS,
} from "@/lib/date";
import { track } from "@/lib/analytics";
import { createPrayer } from "./actions";

const formSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "기도제목을 입력해주세요.")
      .max(50, "50자 이내로 입력해주세요."),
    description: z.string().trim().max(500, "500자 이내로 입력해주세요."),
    durationChoice: z.enum(["7", "14", "30", "custom"]),
    customDays: z.coerce.number().int().optional(),
  })
  .refine(
    (v) =>
      v.durationChoice !== "custom" ||
      (v.customDays !== undefined &&
        v.customDays >= MIN_DURATION_DAYS &&
        v.customDays <= MAX_DURATION_DAYS),
    {
      message: `직접 설정은 ${MIN_DURATION_DAYS}~${MAX_DURATION_DAYS}일 사이로 정해주세요.`,
      path: ["customDays"],
    },
  );

type FormValues = z.infer<typeof formSchema>;

/**
 * 기도제목 만들기. 내 기도방이 있으면 "어디에 나눌까요?"에서 개인 / 기도방을 고른다.
 * 기도방을 고르면 방 사람 모두가 함께 기도하는 사람으로 등록된다.
 */
export function CreatePrayerForm({
  groups = [],
  initialGroupId = null,
}: {
  groups?: { id: string; name: string }[];
  initialGroupId?: string | null;
} = {}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  /** "" = 개인 기도제목, 아니면 기도방 id */
  const [target, setTarget] = useState<string>(
    initialGroupId && groups.some((g) => g.id === initialGroupId) ? initialGroupId : "",
  );
  const group = groups.find((g) => g.id === target) ?? null;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: "", description: "", durationChoice: "7" },
  });

  const [titleLen, setTitleLen] = useState(0);
  const [descLen, setDescLen] = useState(0);
  const choice = watch("durationChoice");

  function onSubmit(values: FormValues) {
    const durationDays =
      values.durationChoice === "custom"
        ? Number(values.customDays)
        : Number(values.durationChoice);

    startTransition(async () => {
      const res = await createPrayer({
        title: values.title,
        description: values.description || undefined,
        durationDays,
        groupId: group?.id,
      });
      if (res.ok) {
        track("prayer_created", { durationDays, group: Boolean(group) });
        if (res.data.groupId) {
          toast.show(`'${group?.name}' 기도방에 올렸어요.`);
          router.replace(`/groups/${res.data.groupId}`);
        } else {
          router.replace(`/prayers/${res.data.prayerId}?created=1`);
        }
        router.refresh();
      } else {
        toast.show(res.message, "error");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      {groups.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-ink">어디에 나눌까요?</legend>
          {[
            { id: "", name: "개인으로", hint: "링크로 원하는 사람만 초대해요" },
            ...groups.map((g) => ({ id: g.id, name: `${g.name} 기도방`, hint: "방 사람 모두가 함께 기도해요" })),
          ].map((o) => {
            const selected = target === o.id;
            return (
              <label
                key={o.id || "personal"}
                className={cn(
                  "flex min-h-[56px] cursor-pointer items-center gap-3 rounded-card border px-4 py-2 transition-colors",
                  selected ? "border-primary bg-primary-soft" : "border-line bg-surface",
                )}
              >
                <input
                  type="radio"
                  name="prayer-target"
                  value={o.id}
                  checked={selected}
                  onChange={() => setTarget(o.id)}
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] text-ink">{o.name}</span>
                  <span className="block text-[12px] text-ink-soft">{o.hint}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      )}
      <Input
        label="기도제목"
        placeholder="함께 기도했으면 하는 내용을 적어주세요."
        maxLength={50}
        counter={{ value: titleLen, max: 50 }}
        error={errors.title?.message}
        {...register("title", {
          onChange: (e) => setTitleLen(e.target.value.trim().length),
        })}
        // 나눌 곳을 먼저 고르게 할 때는 키보드가 바로 올라오지 않게
        autoFocus={groups.length === 0}
      />

      <Textarea
        label="자세한 내용"
        placeholder="기도제목에 대해 조금 더 알려주세요."
        rows={5}
        maxLength={500}
        counter={{ value: descLen, max: 500 }}
        error={errors.description?.message}
        {...register("description", {
          onChange: (e) => setDescLen(e.target.value.trim().length),
        })}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-ink">
          함께 기도할 기간
        </legend>
        <div className="grid grid-cols-4 gap-2">
          {DURATION_PRESETS.map((d) => (
            <ChoiceChip
              key={d}
              label={`${d}일`}
              active={choice === String(d)}
              onClick={() => setValue("durationChoice", String(d) as "7")}
            />
          ))}
          <ChoiceChip
            label="직접"
            active={choice === "custom"}
            onClick={() => setValue("durationChoice", "custom")}
          />
        </div>
        {choice === "custom" && (
          <Input
            type="number"
            inputMode="numeric"
            min={MIN_DURATION_DAYS}
            max={MAX_DURATION_DAYS}
            placeholder={`${MIN_DURATION_DAYS}~${MAX_DURATION_DAYS}일`}
            error={errors.customDays?.message}
            className="mt-1"
            {...register("customDays")}
          />
        )}
      </fieldset>

      {/* 공개 범위 고정 (명세 9) */}
      <div className="rounded-card bg-primary-soft/60 px-4 py-3 text-sm text-primary">
        {group
          ? `'${group.name}' 기도방 사람들만 볼 수 있어요.`
          : "링크 또는 QR을 받은 사람만 볼 수 있어요."}
      </div>

      {/* Privacy 안내 (명세 54) */}
      <div className="flex flex-col gap-1 text-xs leading-relaxed text-ink-soft">
        <p>
          {group
            ? "기도제목은 이 기도방에 들어온 사람에게 보여요. 방을 나가면 방에서 내려가요."
            : "기도제목은 링크 또는 QR을 받은 사람에게 보여요."}
        </p>
        <p>
          다른 사람의 건강·가정사처럼 민감한 내용은 당사자의 동의를 구하고
          신중히 적어주세요.
        </p>
      </div>

      <Button type="submit" size="lg" fullWidth loading={pending}>
        기도제목 만들기
      </Button>
    </form>
  );
}

function ChoiceChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "min-h-[48px] rounded-card border text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary text-white"
          : "border-line bg-surface text-ink-soft hover:border-primary/40",
      )}
    >
      {label}
    </button>
  );
}
