/**
 * Cloudflare Worker 진입점 = OpenNext 가 생성한 워커(.open-next/worker.js) + 크론(scheduled).
 *
 * - fetch: 생성된 워커를 그대로 쓴다(Next 앱).
 * - scheduled: wrangler.jsonc 의 triggers.crons(15분마다)로 실행되어 /api/push/run 을 내부
 *   호출한다. 네트워크를 거치지 않는 같은 워커 안의 호출이며 CRON_SECRET 으로 보호된다.
 *   (OpenNext 의 요청 컨텍스트·D1 바인딩을 그대로 쓰기 위해 라우트를 거친다)
 *
 * `.open-next/worker.js` 는 `opennextjs-cloudflare build` 가 만든다 — 그래서 이 파일은
 * tsconfig 에서 제외하고 wrangler(esbuild)가 번들한다.
 */
// @ts-expect-error: 빌드 시 생성되는 파일
import handler from "./.open-next/worker.js";
import { contentRange, parseRange } from "./src/lib/http/range";

type AssetsBinding = { fetch(input: Request | string): Promise<Response> };
type Env = { CRON_SECRET?: string; ASSETS?: AssetsBinding } & Record<string, unknown>;

/**
 * 랜딩 소개 영상(`/video/*`): 정적 자산은 Range 를 무시하고 늘 전체(200)를 주는데,
 * iOS Safari 는 206 이 없으면 영상을 재생하지 못한다. 그래서 wrangler.jsonc 의
 * assets.run_worker_first 로 이 경로만 워커를 먼저 거치게 하고, 여기서 범위를 잘라 준다.
 */
async function serveVideo(request: Request, assets: AssetsBinding): Promise<Response> {
  const rangeHeader = request.headers.get("range");
  if (!rangeHeader) {
    // Range 없음: 자산 응답 그대로(조건부 요청 304 포함) + 범위 요청 가능 표시
    const res = await assets.fetch(request);
    const headers = new Headers(res.headers);
    headers.set("accept-ranges", "bytes");
    return new Response(request.method === "HEAD" ? null : res.body, { status: res.status, headers });
  }

  const full = await assets.fetch(new Request(request.url));
  if (!full.ok) return full;
  const body = await full.arrayBuffer();
  const size = body.byteLength;
  const headers = new Headers(full.headers);
  headers.set("accept-ranges", "bytes");
  headers.delete("content-encoding");

  const range = parseRange(rangeHeader, size);
  if (range === "unsatisfiable") {
    return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}`, "accept-ranges": "bytes" } });
  }
  if (range === null) {
    headers.set("content-length", String(size));
    return new Response(request.method === "HEAD" ? null : body, { status: 200, headers });
  }
  headers.set("content-range", contentRange(range, size));
  headers.set("content-length", String(range.end - range.start + 1));
  const part = request.method === "HEAD" ? null : body.slice(range.start, range.end + 1);
  return new Response(part, { status: 206, headers });
}

const worker = {
  fetch(request: Request, env: Env, ctx: unknown) {
    const { pathname } = new URL(request.url);
    if (
      env.ASSETS &&
      pathname.startsWith("/video/") &&
      (request.method === "GET" || request.method === "HEAD")
    ) {
      return serveVideo(request, env.ASSETS);
    }
    return handler.fetch(request, env, ctx);
  },

  async scheduled(
    _controller: unknown,
    env: Env,
    ctx: { waitUntil(p: Promise<unknown>): void },
  ) {
    const cronSecret = env.CRON_SECRET?.trim();
    if (!cronSecret) {
      console.warn("[cron] CRON_SECRET 이 없어 매일 알림 발송을 건너뜁니다.");
      return;
    }
    const res = await handler.fetch(
      new Request("https://cron.internal/api/push/run", {
        method: "POST",
        headers: { "x-cron-secret": cronSecret },
      }),
      env,
      ctx,
    );
    console.log("[cron] push/run", res.status, await res.text());
  },
};

export default worker;

// 생성된 워커의 Durable Object 클래스도 그대로 내보낸다(설정 시 필요)
// @ts-expect-error: 빌드 시 생성되는 파일
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
