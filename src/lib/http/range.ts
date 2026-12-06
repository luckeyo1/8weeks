/**
 * HTTP Range 요청 처리 (RFC 9110 §14). 랜딩 소개 영상(`/video/*`)용.
 *
 * Cloudflare Workers 정적 자산은 Range 를 무시하고 늘 파일 전체(200)를 준다.
 * iOS Safari 는 영상 재생에 `206 Partial Content` 가 꼭 필요해서, worker.ts 가 이 함수로
 * 요청 범위를 잘라 준다. 한 구간만 지원하고, 여러 구간·잘못된 형식은 무시(전체 200)한다.
 */
export type ByteRange = { start: number; end: number }; // end 포함

/**
 * - `null`: Range 가 없거나 지원하지 않는 형식 → 전체(200)로 응답
 * - `"unsatisfiable"`: 파일 범위를 벗어남 → 416
 */
export function parseRange(header: string | null, size: number): ByteRange | "unsatisfiable" | null {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return null;
  const [, a, b] = m;
  if (a === "" && b === "") return null;

  if (a === "") {
    // 끝에서 n 바이트
    const n = Number(b);
    if (n === 0 || size === 0) return "unsatisfiable";
    return { start: Math.max(0, size - n), end: size - 1 };
  }

  const start = Number(a);
  if (start >= size) return "unsatisfiable";
  if (b === "") return { start, end: size - 1 };
  const end = Number(b);
  if (end < start) return null;
  return { start, end: Math.min(end, size - 1) };
}

/** 206 응답 헤더 값 */
export function contentRange({ start, end }: ByteRange, size: number): string {
  return `bytes ${start}-${end}/${size}`;
}
