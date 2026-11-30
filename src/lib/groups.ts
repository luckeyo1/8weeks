import { z } from "zod";

/**
 * 그룹 기도방 — 규칙(순수 함수). 저장: prayer_groups / prayer_group_members (migrations/0015).
 * 방 사람 모두가 각자 기도제목을 올리고(제목마다 기간), 기도 체크·소식만 주고받는다(댓글·채팅 없음).
 */

export const GROUP_NAME_MAX = 30;
export const GROUP_DESCRIPTION_MAX = 200;
/** 한 방의 최대 인원 (기도제목을 올릴 때 방 사람 모두를 참여자로 등록하므로 상한을 둔다) */
export const MAX_GROUP_MEMBERS = 50;

export const groupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "기도방 이름을 입력해 주세요.")
    .max(GROUP_NAME_MAX, `기도방 이름은 ${GROUP_NAME_MAX}자까지예요.`),
  description: z
    .string()
    .trim()
    .max(GROUP_DESCRIPTION_MAX, `소개는 ${GROUP_DESCRIPTION_MAX}자까지예요.`)
    .optional()
    .transform((v) => (v ? v : undefined)),
});

export type GroupRole = "LEADER" | "MEMBER";
export type GroupMemberStatus = "ACTIVE" | "LEFT" | "REMOVED";

/**
 * 초대 링크로 들어올 때의 판단.
 * - insert: 처음 들어옴 / reactivate: 나갔다가 다시 들어옴
 * - already: 이미 방에 있음 / removed: 방장이 내보낸 사람(다시 못 들어옴) / full: 인원 초과
 */
export type JoinDecision =
  | "insert"
  | "reactivate"
  | "already"
  | "removed"
  | "full";

export function decideJoin(
  existing: { status: GroupMemberStatus } | null,
  activeMembers: number,
): JoinDecision {
  if (existing?.status === "ACTIVE") return "already";
  if (existing?.status === "REMOVED") return "removed";
  if (activeMembers >= MAX_GROUP_MEMBERS) return "full";
  return existing ? "reactivate" : "insert";
}

export function canManageGroup(role: GroupRole | null | undefined): boolean {
  return role === "LEADER";
}

/** 초대 메시지 (카카오톡 등으로 보낼 글) */
export function groupInviteText(groupName: string, leaderName: string): string {
  return `${leaderName}님이 '${groupName}' 기도방에 초대했어요. 서로의 기도제목을 함께 품어요.`;
}
