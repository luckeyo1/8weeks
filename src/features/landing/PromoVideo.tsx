"use client";

import { useRef, useState } from "react";

const SRC = "/video/promo.mp4";
const POSTER = "/video/promo-poster.jpg";

/**
 * 랜딩 소개 영상 (40초, 소리 있음).
 * 누르기 전에는 커버 이미지만 보여 주고 영상은 받지 않는다(preload="none") — 데이터·배터리 절약.
 * 누르면 소리와 함께 재생되고 기본 컨트롤(일시정지·소리·전체화면)이 나온다. 끝나면 처음 상태로 돌아간다.
 */
export function PromoVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  function play() {
    const video = ref.current;
    if (!video) return;
    setStarted(true);
    // 재생이 막혀도(네트워크 등) 컨트롤이 보이니 다시 누를 수 있다
    video.play().catch(() => {});
  }

  function reset() {
    const video = ref.current;
    if (video) video.currentTime = 0;
    setStarted(false);
  }

  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-[22px] border border-line bg-canvas shadow-pop">
      <video
        ref={ref}
        src={SRC}
        poster={POSTER}
        preload="none"
        playsInline
        controls={started}
        onEnded={reset}
        aria-label="기도 동행 소개 영상"
        className="h-full w-full object-cover"
      />
      {!started && (
        <button
          type="button"
          onClick={play}
          aria-label="소개 영상 재생 (40초, 소리 있음)"
          className="group absolute inset-0 flex items-end justify-center pb-[6%] focus-visible:outline-none"
        >
          {/* 커버 아래쪽 빈 곳에 둔다 (가운데는 커버 문구·그림을 가림) */}
          <span className="flex h-12 items-center gap-2 rounded-pill bg-primary pl-1.5 pr-4 text-[14px] font-semibold text-white shadow-pop transition-transform group-hover:scale-105 group-active:scale-95 group-focus-visible:ring-4 group-focus-visible:ring-primary/30">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
              <svg viewBox="0 0 24 24" aria-hidden className="ml-0.5 h-5 w-5">
                <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
              </svg>
            </span>
            영상 보기 · 40초
          </span>
        </button>
      )}
    </div>
  );
}
