import "server-only";

import { dbAll, dbFirst, isMissingSchemaError } from "@/lib/db";
import { publicEnv } from "@/lib/env";
import { addDaysISO, appTodayISO, daysLeft } from "@/lib/date";
import { computeEffectiveStatus } from "@/lib/status";
import { AppError } from "@/lib/errors";
import { MAX_GROUP_MEMBERS, type GroupMemberStatus } from "@/lib/groups";
import type {
  GroupInvitePreview,
  GroupMember,
  GroupRole,
  GroupRoom,
  GroupSummary,
  ParticipatingPrayer,
} from "@/types/domain";
import type { PrayerRow } from "@/types/db";

/**
 * 그룹 기도방 조회. 방 사람(ACTIVE)만 방 안을 볼 수 있다.
 * 테이블이 없으면(마이그레이션 0015 전) null 을 돌려 화면에서 기능을 숨긴다.
 */

export type GroupRow = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  invite_token: string;
  status: "ACTIVE" | "CLOSED";
  created_at: string;
};

const ENDED_WINDOW_DAYS = 30;

export function groupInviteUrl(token: string): string {
  return `${publicEnv.siteUrl}/g/${token}`;
}

function placeholders(n: number): string {
  return Array.from({ length: n }, () => "?").join(",");
}

/** 내 기도방 목록 (닫힌 방 제외). 테이블이 없으면 null */
export async function getMyGroups(
  userId: string,
): Promise<GroupSummary[] | null> {
  const today = appTodayISO();
  try {
    const rows = await dbAll<{
      id: string;
      name: string;
      description: string | null;
      role: GroupRole;
      members: number;
      active: number;
    }>(
      `select g.id, g.name, g.description, m.role,
         (select count(*) from prayer_group_members x where x.group_id = g.id and x.status = 'ACTIVE') as members,
         (select count(*) from prayers p where p.group_id = g.id and p.status = 'ACTIVE' and p.end_date >= ?) as active
       from prayer_group_members m join prayer_groups g on g.id = m.group_id
       where m.user_id = ? and m.status = 'ACTIVE' and g.status = 'ACTIVE'
       order by g.created_at desc`,
      [today, userId],
    );
    return rows.map((r) => ({
      groupId: r.id,
      name: r.name,
      description: r.description,
      myRole: r.role,
      memberCount: r.members,
      activePrayerCount: r.active,
    }));
  } catch (e) {
    if (isMissingSchemaError(e)) return null;
    throw e;
  }
}

/** 방과 내 자격. 방이 없으면 NOT_FOUND, 방 사람이 아니면 FORBIDDEN */
export async function requireGroupMember(
  groupId: string,
  userId: string,
): Promise<{ group: GroupRow; role: GroupRole }> {
  const group = await dbFirst<GroupRow>(
    "select * from prayer_groups where id = ?",
    [groupId],
  );
  if (!group) throw new AppError("NOT_FOUND", "기도방을 찾을 수 없어요.");
  const me = await dbFirst<{ role: GroupRole; status: GroupMemberStatus }>(
    "select role, status from prayer_group_members where group_id = ? and user_id = ?",
    [groupId, userId],
  );
  if (!me || me.status !== "ACTIVE") {
    throw new AppError("FORBIDDEN", "이 기도방에 들어와 있지 않아요.");
  }
  return { group, role: me.role };
}

/** 기도방 화면 (방 사람만). 테이블이 없으면 null */
export async function getGroupRoom(
  groupId: string,
  userId: string,
): Promise<GroupRoom | null> {
  try {
    const { group, role } = await requireGroupMember(groupId, userId);
    if (group.status !== "ACTIVE") {
      throw new AppError("NOT_FOUND", "닫힌 기도방이에요.");
    }
    const today = appTodayISO();

    const memberRows = await dbAll<{
      user_id: string;
      nickname: string | null;
      role: GroupRole;
    }>(
      `select m.user_id, u.nickname, m.role from prayer_group_members m
         join users u on u.id = m.user_id
        where m.group_id = ? and m.status = 'ACTIVE'
        order by case m.role when 'LEADER' then 0 else 1 end, m.joined_at asc`,
      [groupId],
    );
    const members: GroupMember[] = memberRows.map((m) => ({
      userId: m.user_id,
      nickname: m.nickname,
      role: m.role,
      isMe: m.user_id === userId,
    }));
    const names = new Map(
      memberRows.map((m) => [m.user_id, m.nickname ?? "이름 없음"]),
    );

    const prayers = await dbAll<PrayerRow>(
      `select * from prayers where group_id = ? and status != 'DELETED'
         and end_date >= ? order by created_at desc`,
      [groupId, addDaysISO(today, -ENDED_WINDOW_DAYS)],
    );
    const ids = prayers.map((p) => p.id);
    const [checks, parts] = ids.length
      ? await Promise.all([
          dbAll<{ prayer_id: string }>(
            `select prayer_id from prayer_checks where user_id = ? and check_date = ? and prayer_id in (${placeholders(ids.length)})`,
            [userId, today, ...ids],
          ),
          dbAll<{
            id: string;
            prayer_id: string;
            status: ParticipatingPrayer["participantStatus"];
          }>(
            `select id, prayer_id, status from prayer_participants
              where user_id = ? and removed = 0 and status != 'LEFT' and prayer_id in (${placeholders(ids.length)})`,
            [userId, ...ids],
          ),
        ])
      : [[], []];
    const checked = new Set(checks.map((c) => c.prayer_id));
    const myPart = new Map(parts.map((p) => [p.prayer_id, p]));

    const active: GroupRoom["prayers"] = [];
    const ended: GroupRoom["ended"] = [];
    for (const p of prayers) {
      const mine = p.owner_id === userId;
      const status = computeEffectiveStatus(p.status, p.end_date, today);
      const ownerName = names.get(p.owner_id) ?? "이름 없음";
      if (status !== "ACTIVE") {
        ended.push({
          prayerId: p.id,
          title: p.title,
          ownerName,
          status,
          endDate: p.end_date,
          mine,
        });
        continue;
      }
      const part = myPart.get(p.id);
      // 내 것이 아니고 참여도 하지 않는(직접 그만둔) 기도제목은 체크할 수 없으므로 보여 주지 않는다
      if (!mine && !part) continue;
      active.push({
        mine,
        prayer: {
          prayerId: p.id,
          owner: { nickname: ownerName, profileImageUrl: null },
          title: p.title,
          description: p.description,
          startDate: p.start_date,
          endDate: p.end_date,
          status,
          daysLeft: daysLeft(p.end_date, today),
          checkedToday: checked.has(p.id),
          participantId: part?.id ?? "",
          participantStatus: part?.status ?? "ACTIVE",
          group: null,
        },
      });
    }

    return {
      groupId: group.id,
      name: group.name,
      description: group.description,
      myRole: role,
      leaderName: names.get(group.owner_id) ?? "방장",
      inviteUrl: groupInviteUrl(group.invite_token),
      members,
      prayers: active,
      ended,
    };
  } catch (e) {
    if (isMissingSchemaError(e)) return null;
    throw e;
  }
}

/**
 * 초대 링크 미리보기 (비로그인 포함). 방에 들어오기 전에는 방 이름·방장 이름·인원만 보여 준다
 * (방 사람 이름·기도제목은 들어온 뒤에만). 테이블이 없으면 null.
 */
export async function getGroupInvitePreview(
  token: string,
  viewerId: string | null,
): Promise<GroupInvitePreview | null> {
  try {
    const group = await dbFirst<
      GroupRow & { leader: string | null; members: number }
    >(
      `select g.*, u.nickname as leader,
         (select count(*) from prayer_group_members x where x.group_id = g.id and x.status = 'ACTIVE') as members
       from prayer_groups g join users u on u.id = g.owner_id
       where g.invite_token = ?`,
      [token],
    );
    if (!group)
      throw new AppError("INVALID_TOKEN", "유효하지 않은 기도방 초대예요.");

    let relation: GroupInvitePreview["relation"] = viewerId ? "NONE" : "GUEST";
    if (viewerId) {
      const me = await dbFirst<{ status: GroupMemberStatus }>(
        "select status from prayer_group_members where group_id = ? and user_id = ?",
        [group.id, viewerId],
      );
      if (me?.status === "ACTIVE") relation = "MEMBER";
      else if (me?.status === "REMOVED") relation = "REMOVED";
    }

    return {
      token,
      name: group.name,
      leaderName: group.leader ?? "방장",
      memberCount: group.members,
      status: group.status,
      relation,
      groupId: relation === "MEMBER" ? group.id : null,
      full: group.members >= MAX_GROUP_MEMBERS,
    };
  } catch (e) {
    if (isMissingSchemaError(e)) return null;
    throw e;
  }
}

/** 기도제목 카드의 방 이름 (홈 등). 닫힌 방·테이블 없음이면 빠진다 */
export async function getGroupNames(
  groupIds: (string | null | undefined)[],
): Promise<Map<string, string>> {
  const ids = Array.from(
    new Set(groupIds.filter((g): g is string => Boolean(g))),
  );
  const map = new Map<string, string>();
  if (ids.length === 0) return map;
  try {
    const rows = await dbAll<{ id: string; name: string }>(
      `select id, name from prayer_groups where status = 'ACTIVE' and id in (${placeholders(ids.length)})`,
      ids,
    );
    for (const r of rows) map.set(r.id, r.name);
  } catch (e) {
    if (!isMissingSchemaError(e)) throw e;
  }
  return map;
}
