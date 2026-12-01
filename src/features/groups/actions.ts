"use server";

import { revalidatePath } from "next/cache";
import { getAuthUser, getMyProfile } from "@/features/auth/service";
import {
  dbAll,
  dbBatch,
  dbFirst,
  dbRun,
  isMissingSchemaError,
  newId,
} from "@/lib/db";
import { AppError, toActionError, ok, type ActionResult } from "@/lib/errors";
import { appTodayISO } from "@/lib/date";
import { generateShareToken, isValidShareTokenFormat } from "@/lib/token";
import {
  canManageGroup,
  decideJoin,
  groupSchema,
  type GroupMemberStatus,
} from "@/lib/groups";
import { requireGroupMember } from "@/services/groups";
import { computeEffectiveStatus } from "@/lib/status";
import type { PrayerStatus } from "@/types/db";

const NOT_READY = "기도방 기능을 준비하고 있어요. 잠시 후 다시 시도해 주세요.";

async function requireUser(): Promise<string> {
  const uid = await getAuthUser();
  if (!uid) throw new AppError("UNAUTHENTICATED", "로그인이 필요해요.");
  const profile = await getMyProfile();
  if (!profile) throw new AppError("UNAUTHENTICATED", "로그인이 필요해요.");
  return uid;
}

/** 테이블이 없으면(마이그레이션 0015 전) 안내 문구로 바꾼다 */
async function guarded<T>(
  fn: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (e) {
    if (isMissingSchemaError(e))
      return toActionError(new AppError("UNKNOWN", NOT_READY));
    return toActionError(e);
  }
}

function isUniqueViolation(e: unknown): boolean {
  return e instanceof Error && /UNIQUE|constraint/i.test(e.message);
}

function revalidateGroups(groupId?: string) {
  revalidatePath("/home");
  revalidatePath("/groups");
  if (groupId) revalidatePath(`/groups/${groupId}`);
}

/**
 * 방 사람의 참여를 끝낸다(나가기·내보내기 공통).
 * - 그 사람이 참여하던 방 기도제목 → 참여 종료
 * - 그 사람이 올린 기도제목 → 방에서 내리고, 방 사람들의 참여도 끝낸다(따로 초대받은 사람은 그대로)
 */
async function detachMember(
  groupId: string,
  userId: string,
  status: "LEFT" | "REMOVED",
) {
  await dbBatch([
    {
      sql: `update prayer_participants set status = 'LEFT', left_at = datetime('now')
             where user_id = ? and status != 'LEFT'
               and prayer_id in (select id from prayers where group_id = ?)`,
      params: [userId, groupId],
    },
    {
      sql: `update prayer_participants set status = 'LEFT', left_at = datetime('now')
             where status != 'LEFT'
               and prayer_id in (select id from prayers where group_id = ? and owner_id = ?)
               and user_id in (select user_id from prayer_group_members where group_id = ?)`,
      params: [groupId, userId, groupId],
    },
    {
      sql: "update prayers set group_id = null, updated_at = datetime('now') where group_id = ? and owner_id = ?",
      params: [groupId, userId],
    },
    {
      sql: "update prayer_group_members set status = ?, left_at = datetime('now') where group_id = ? and user_id = ?",
      params: [status, groupId, userId],
    },
  ]);
}

/** 기도방 만들기 — 만든 사람이 방장 */
export async function createGroup(input: {
  name: string;
  description?: string;
}): Promise<ActionResult<{ groupId: string }>> {
  return guarded(async () => {
    const uid = await requireUser();
    const parsed = groupSchema.safeParse(input);
    if (!parsed.success)
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message);

    const groupId = newId();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await dbBatch([
          {
            sql: "insert into prayer_groups (id, owner_id, name, description, invite_token) values (?, ?, ?, ?, ?)",
            params: [
              groupId,
              uid,
              parsed.data.name,
              parsed.data.description ?? null,
              generateShareToken(),
            ],
          },
          {
            sql: "insert into prayer_group_members (group_id, user_id, role) values (?, ?, 'LEADER')",
            params: [groupId, uid],
          },
        ]);
        revalidateGroups(groupId);
        return ok({ groupId });
      } catch (e) {
        if (!isUniqueViolation(e)) throw e; // 초대 토큰 충돌이면 다시
      }
    }
    throw new AppError("UNKNOWN");
  });
}

/** 초대 링크로 기도방 들어가기 — 진행 중인 방 기도제목에 함께 기도하는 사람으로 등록된다 */
export async function joinGroup(
  token: string,
): Promise<ActionResult<{ groupId: string }>> {
  return guarded(async () => {
    if (!isValidShareTokenFormat(token))
      throw new AppError("INVALID_TOKEN", "유효하지 않은 기도방 초대예요.");
    const uid = await requireUser();

    const group = await dbFirst<{ id: string; status: string }>(
      "select id, status from prayer_groups where invite_token = ?",
      [token],
    );
    if (!group)
      throw new AppError("INVALID_TOKEN", "유효하지 않은 기도방 초대예요.");
    if (group.status !== "ACTIVE")
      throw new AppError("NOT_FOUND", "닫힌 기도방이에요.");

    const existing = await dbFirst<{ status: GroupMemberStatus }>(
      "select status from prayer_group_members where group_id = ? and user_id = ?",
      [group.id, uid],
    );
    const count = await dbFirst<{ n: number }>(
      "select count(*) as n from prayer_group_members where group_id = ? and status = 'ACTIVE'",
      [group.id],
    );
    const decision = decideJoin(existing, count?.n ?? 0);
    if (decision === "already") return ok({ groupId: group.id });
    if (decision === "removed") {
      throw new AppError(
        "FORBIDDEN",
        "방장이 내보낸 기도방이라 다시 들어갈 수 없어요.",
      );
    }
    if (decision === "full")
      throw new AppError("VALIDATION", "기도방 인원이 가득 찼어요.");

    // 진행 중인 방 기도제목(내 것 제외)에 참여 등록 — 내가 직접 그만뒀거나 해제된 것은 다시 넣지 않는다
    const today = appTodayISO();
    const prayers = await dbAll<{ id: string }>(
      "select id from prayers where group_id = ? and status = 'ACTIVE' and end_date >= ? and owner_id != ?",
      [group.id, today, uid],
    );
    await dbBatch([
      decision === "insert"
        ? {
            sql: "insert into prayer_group_members (group_id, user_id, role) values (?, ?, 'MEMBER')",
            params: [group.id, uid],
          }
        : {
            sql: "update prayer_group_members set status = 'ACTIVE', left_at = null, joined_at = datetime('now') where group_id = ? and user_id = ?",
            params: [group.id, uid],
          },
      ...prayers.map((p) => ({
        sql: `insert into prayer_participants (id, prayer_id, user_id, status) values (?, ?, ?, 'ACTIVE')
              on conflict(prayer_id, user_id) do update set status = 'ACTIVE', left_at = null
              where prayer_participants.removed = 0`,
        params: [newId(), p.id, uid],
      })),
    ]);

    revalidateGroups(group.id);
    return ok({ groupId: group.id });
  });
}

/** 기도방 나가기 (방장은 나갈 수 없고 방을 닫는다) */
export async function leaveGroup(groupId: string): Promise<ActionResult> {
  return guarded(async () => {
    const uid = await requireUser();
    const { role } = await requireGroupMember(groupId, uid);
    if (canManageGroup(role)) {
      throw new AppError(
        "VALIDATION",
        "방장은 나갈 수 없어요. 기도방을 닫아 주세요.",
      );
    }
    await detachMember(groupId, uid, "LEFT");
    revalidateGroups(groupId);
    return ok(undefined);
  });
}

/** 방장: 사람 내보내기 (다시 들어올 수 없다) */
export async function removeGroupMember(
  groupId: string,
  userId: string,
): Promise<ActionResult> {
  return guarded(async () => {
    const uid = await requireUser();
    const { role } = await requireGroupMember(groupId, uid);
    if (!canManageGroup(role))
      throw new AppError("FORBIDDEN", "방장만 할 수 있어요.");
    if (userId === uid)
      throw new AppError("VALIDATION", "방장은 내보낼 수 없어요.");
    const target = await dbFirst<{ status: GroupMemberStatus }>(
      "select status from prayer_group_members where group_id = ? and user_id = ?",
      [groupId, userId],
    );
    if (!target || target.status !== "ACTIVE")
      throw new AppError("NOT_FOUND", "방에 없는 사람이에요.");
    await detachMember(groupId, userId, "REMOVED");
    revalidateGroups(groupId);
    return ok(undefined);
  });
}

/** 방장: 이름·소개 바꾸기 */
export async function updateGroup(
  groupId: string,
  input: { name: string; description?: string },
): Promise<ActionResult> {
  return guarded(async () => {
    const uid = await requireUser();
    const { role } = await requireGroupMember(groupId, uid);
    if (!canManageGroup(role))
      throw new AppError("FORBIDDEN", "방장만 할 수 있어요.");
    const parsed = groupSchema.safeParse(input);
    if (!parsed.success)
      throw new AppError("VALIDATION", parsed.error.issues[0]?.message);
    await dbRun(
      "update prayer_groups set name = ?, description = ?, updated_at = datetime('now') where id = ?",
      [parsed.data.name, parsed.data.description ?? null, groupId],
    );
    revalidateGroups(groupId);
    return ok(undefined);
  });
}

/** 방장: 초대 링크 새로 만들기 (이전 링크는 더 이상 쓸 수 없다) */
export async function reissueGroupInvite(
  groupId: string,
): Promise<ActionResult> {
  return guarded(async () => {
    const uid = await requireUser();
    const { role } = await requireGroupMember(groupId, uid);
    if (!canManageGroup(role))
      throw new AppError("FORBIDDEN", "방장만 할 수 있어요.");
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await dbRun(
          "update prayer_groups set invite_token = ?, updated_at = datetime('now') where id = ?",
          [generateShareToken(), groupId],
        );
        revalidateGroups(groupId);
        return ok(undefined);
      } catch (e) {
        if (!isUniqueViolation(e)) throw e;
      }
    }
    throw new AppError("UNKNOWN");
  });
}

/** 방장: 기도방 닫기 — 새로 들어오거나 올릴 수 없다. 이미 올린 기도제목은 기간이 끝날 때까지 계속 함께 기도한다 */
export async function closeGroup(groupId: string): Promise<ActionResult> {
  return guarded(async () => {
    const uid = await requireUser();
    const { role } = await requireGroupMember(groupId, uid);
    if (!canManageGroup(role))
      throw new AppError("FORBIDDEN", "방장만 할 수 있어요.");
    await dbRun(
      "update prayer_groups set status = 'CLOSED', updated_at = datetime('now') where id = ?",
      [groupId],
    );
    revalidateGroups(groupId);
    return ok(undefined);
  });
}

type OwnedPrayerRow = {
  id: string;
  owner_id: string;
  status: PrayerStatus;
  end_date: string;
  group_id: string | null;
};

async function loadOwnPrayer(
  prayerId: string,
  uid: string,
): Promise<OwnedPrayerRow> {
  const prayer = await dbFirst<OwnedPrayerRow>(
    "select id, owner_id, status, end_date, group_id from prayers where id = ?",
    [prayerId],
  );
  if (!prayer || prayer.status === "DELETED") throw new AppError("NOT_FOUND");
  if (prayer.owner_id !== uid) throw new AppError("FORBIDDEN");
  return prayer;
}

function revalidatePrayer(prayerId: string, groupId: string) {
  revalidateGroups(groupId);
  revalidatePath(`/prayers/${prayerId}`);
  revalidatePath("/my-prayers");
}

/**
 * 이미 만든 내 기도제목을 기도방에 올린다 (진행 중인 것만, 한 방에만).
 * 방 사람 모두(나 제외)를 함께 기도하는 사람으로 등록한다(방에 들어올 때와 같은 규칙).
 * 지금 함께 기도하는 분은 그대로이고, 내가 접근을 해제한 분은 다시 넣지 않는다.
 */
export async function sharePrayerToGroup(
  prayerId: string,
  groupId: string,
): Promise<ActionResult<{ groupId: string }>> {
  return guarded(async () => {
    const uid = await requireUser();
    const prayer = await loadOwnPrayer(prayerId, uid);
    if (prayer.group_id)
      throw new AppError("VALIDATION", "이미 기도방에 올라가 있어요.");
    if (
      computeEffectiveStatus(prayer.status, prayer.end_date, appTodayISO()) !==
      "ACTIVE"
    ) {
      throw new AppError(
        "VALIDATION",
        "진행 중인 기도제목만 올릴 수 있어요. 기간을 연장한 뒤 올려 주세요.",
      );
    }
    const { group } = await requireGroupMember(groupId, uid);
    if (group.status !== "ACTIVE")
      throw new AppError("NOT_FOUND", "닫힌 기도방이에요.");

    const members = await dbAll<{ user_id: string }>(
      "select user_id from prayer_group_members where group_id = ? and status = 'ACTIVE' and user_id != ?",
      [groupId, uid],
    );
    await dbBatch([
      {
        sql: "update prayers set group_id = ?, updated_at = datetime('now') where id = ? and group_id is null",
        params: [groupId, prayerId],
      },
      ...members.map((m) => ({
        sql: `insert into prayer_participants (id, prayer_id, user_id, status) values (?, ?, ?, 'ACTIVE')
              on conflict(prayer_id, user_id) do update set status = 'ACTIVE', left_at = null
              where prayer_participants.removed = 0`,
        params: [newId(), prayerId, m.user_id],
      })),
    ]);
    revalidatePrayer(prayerId, groupId);
    return ok({ groupId });
  });
}

/**
 * 내 기도제목을 기도방에서 내린다. 방 사람들의 함께 기도는 끝나고(방을 나갈 때와 같은 규칙),
 * 링크로 따로 초대한 분은 그대로다. 기도제목은 내 개인 기도제목으로 남는다.
 */
export async function removePrayerFromGroup(
  prayerId: string,
): Promise<ActionResult> {
  return guarded(async () => {
    const uid = await requireUser();
    const prayer = await loadOwnPrayer(prayerId, uid);
    const groupId = prayer.group_id;
    if (!groupId) return ok(undefined);
    await dbBatch([
      {
        sql: `update prayer_participants set status = 'LEFT', left_at = datetime('now')
               where prayer_id = ? and status != 'LEFT'
                 and user_id in (select user_id from prayer_group_members where group_id = ?)`,
        params: [prayerId, groupId],
      },
      {
        sql: "update prayers set group_id = null, updated_at = datetime('now') where id = ?",
        params: [prayerId],
      },
    ]);
    revalidatePrayer(prayerId, groupId);
    return ok(undefined);
  });
}
