import { describe, expect, it } from "vitest";
import { contentRange, parseRange } from "./range";

const SIZE = 1000;

describe("parseRange", () => {
  it("Range 가 없거나 형식이 다르면 전체(null)", () => {
    expect(parseRange(null, SIZE)).toBeNull();
    expect(parseRange("", SIZE)).toBeNull();
    expect(parseRange("items=0-1", SIZE)).toBeNull();
    expect(parseRange("bytes=-", SIZE)).toBeNull();
    expect(parseRange("bytes=abc-1", SIZE)).toBeNull();
  });

  it("여러 구간은 지원하지 않아 전체(null)", () => {
    expect(parseRange("bytes=0-1,5-9", SIZE)).toBeNull();
  });

  it("시작-끝 (Safari 첫 요청 bytes=0-1)", () => {
    expect(parseRange("bytes=0-1", SIZE)).toEqual({ start: 0, end: 1 });
    expect(parseRange("bytes=100-199", SIZE)).toEqual({ start: 100, end: 199 });
  });

  it("끝이 파일보다 크면 파일 끝까지", () => {
    expect(parseRange("bytes=900-5000", SIZE)).toEqual({ start: 900, end: 999 });
  });

  it("시작만 있으면 끝까지", () => {
    expect(parseRange("bytes=990-", SIZE)).toEqual({ start: 990, end: 999 });
  });

  it("끝에서 n 바이트", () => {
    expect(parseRange("bytes=-10", SIZE)).toEqual({ start: 990, end: 999 });
    expect(parseRange("bytes=-5000", SIZE)).toEqual({ start: 0, end: 999 });
  });

  it("끝이 시작보다 앞이면 무시(null)", () => {
    expect(parseRange("bytes=10-5", SIZE)).toBeNull();
  });

  it("파일 범위를 벗어나면 unsatisfiable", () => {
    expect(parseRange("bytes=1000-", SIZE)).toBe("unsatisfiable");
    expect(parseRange("bytes=5000-6000", SIZE)).toBe("unsatisfiable");
    expect(parseRange("bytes=-0", SIZE)).toBe("unsatisfiable");
    expect(parseRange("bytes=0-1", 0)).toBe("unsatisfiable");
  });
});

describe("contentRange", () => {
  it("bytes 시작-끝/전체", () => {
    expect(contentRange({ start: 0, end: 1 }, SIZE)).toBe("bytes 0-1/1000");
  });
});
