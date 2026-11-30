import { describe, expect, it } from "vitest";
import {
  MAX_GROUP_MEMBERS,
  canManageGroup,
  decideJoin,
  groupInviteText,
  groupSchema,
} from "./groups";

describe("groupSchema", () => {
  it("이름은 앞뒤 공백을 빼고 1~30자, 소개는 비우면 없음", () => {
    expect(
      groupSchema.parse({ name: "  사랑 목장 ", description: "  " }),
    ).toEqual({
      name: "사랑 목장",
      description: undefined,
    });
    expect(groupSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(groupSchema.safeParse({ name: "가".repeat(31) }).success).toBe(
      false,
    );
    expect(
      groupSchema.safeParse({ name: "목장", description: "가".repeat(201) })
        .success,
    ).toBe(false);
  });
});

describe("decideJoin", () => {
  it("처음·재입장·이미 있음·내보낸 사람·인원 초과", () => {
    expect(decideJoin(null, 3)).toBe("insert");
    expect(decideJoin({ status: "LEFT" }, 3)).toBe("reactivate");
    expect(decideJoin({ status: "ACTIVE" }, 3)).toBe("already");
    expect(decideJoin({ status: "REMOVED" }, 3)).toBe("removed");
    expect(decideJoin(null, MAX_GROUP_MEMBERS)).toBe("full");
    expect(decideJoin({ status: "LEFT" }, MAX_GROUP_MEMBERS)).toBe("full");
    // 이미 방에 있으면 인원과 관계없이 그대로
    expect(decideJoin({ status: "ACTIVE" }, MAX_GROUP_MEMBERS)).toBe("already");
  });
});

describe("권한·문구", () => {
  it("방장만 관리", () => {
    expect(canManageGroup("LEADER")).toBe(true);
    expect(canManageGroup("MEMBER")).toBe(false);
    expect(canManageGroup(null)).toBe(false);
  });
  it("초대 메시지", () => {
    expect(groupInviteText("사랑 목장", "다은")).toContain(
      "다은님이 '사랑 목장' 기도방에 초대했어요",
    );
  });
});
