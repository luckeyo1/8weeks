"use client";

import Link from "next/link";
import { PrayerCard } from "@/components/PrayerCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatKoreanDate } from "@/lib/date";
import type { GroupRoom } from "@/types/domain";
import { GroupInvite } from "./GroupInvite";
import { GroupManage } from "./GroupManage";

/**
 * 기도방 화면: 방 사람·진행 중인 기도제목(각자 체크)·최근 마무리된 기도제목·초대·관리.
 * 기도 체크와 소식만 주고받는다(댓글·채팅·횟수 비교 없음 — README 원칙).
 */
export function GroupRoomView({ room, justCreated }: { room: GroupRoom; justCreated: boolean }) {
  const alone = room.members.length <= 1;
  return (
    <div className="flex flex-col gap-6">
      {room.description && (
        <p className="-mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
          {room.description}
        </p>
      )}

      {(justCreated || alone) && (
        <section className="card flex flex-col gap-3 border-primary/30 bg-primary-soft/40 p-4">
          <p className="text-[15px] font-semibold text-ink">
            {justCreated ? "🌱 기도방을 만들었어요" : "아직 혼자 있는 방이에요"}
          </p>
          <p className="text-sm leading-relaxed text-ink-soft">
            목장·셀 단톡방에 초대 링크를 보내 주세요. 들어온 사람은 서로의 기도제목을 함께 품을 수 있어요.
          </p>
          <GroupInvite inviteUrl={room.inviteUrl} groupName={room.name} leaderName={room.leaderName} />
        </section>
      )}

      <section className="flex flex-col gap-2" aria-labelledby="group-members-heading">
        <h2 id="group-members-heading" className="text-[15px] font-semibold text-ink">
          함께하는 사람
        </h2>
        <ul className="flex flex-wrap gap-1.5">
          {room.members.map((m) => (
            <li
              key={m.userId}
              className="inline-flex items-center gap-1 rounded-pill border border-line bg-surface px-3 py-1.5 text-[13px] text-ink"
            >
              {m.nickname ?? "이름 없음"}
              {m.isMe && <span className="text-ink-soft">(나)</span>}
              {m.role === "LEADER" && (
                <span className="rounded-pill bg-primary-soft px-1.5 text-[11px] font-medium text-primary">
                  방장
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="group-prayers-heading">
        <div className="flex items-center justify-between">
          <h2 id="group-prayers-heading" className="text-[15px] font-semibold text-ink">
            함께 기도할 제목
          </h2>
          <Link
            href={`/prayers/new?group=${room.groupId}`}
            className="inline-flex min-h-[40px] items-center rounded-pill bg-primary px-4 text-[14px] font-semibold text-white hover:bg-primary-hover"
          >
            기도제목 올리기
          </Link>
        </div>
        {room.prayers.length === 0 ? (
          <p className="card p-5 text-center text-sm leading-relaxed text-ink-soft">
            아직 올라온 기도제목이 없어요.
            <br />
            먼저 나의 기도제목을 나눠 보세요.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {room.prayers.map(({ prayer, mine }) => (
              <PrayerCard key={prayer.prayerId} prayer={prayer} own={mine} />
            ))}
          </div>
        )}
      </section>

      {room.ended.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="group-ended-heading">
          <h2 id="group-ended-heading" className="text-[15px] font-semibold text-ink">
            최근 마무리된 기도
          </h2>
          <ul className="card divide-y divide-line">
            {room.ended.map((p) => (
              <li key={p.prayerId}>
                <Link
                  href={`/prayers/${p.prayerId}`}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-canvas"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{p.title}</span>
                    <span className="block text-[12px] text-ink-soft">
                      {p.mine ? "나" : p.ownerName} · {formatKoreanDate(p.endDate)}까지
                    </span>
                  </span>
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!justCreated && !alone && (
        <section className="flex flex-col gap-2" aria-labelledby="group-invite-heading">
          <h2 id="group-invite-heading" className="text-[15px] font-semibold text-ink">
            초대하기
          </h2>
          <GroupInvite inviteUrl={room.inviteUrl} groupName={room.name} leaderName={room.leaderName} />
        </section>
      )}

      <GroupManage room={room} />
    </div>
  );
}
