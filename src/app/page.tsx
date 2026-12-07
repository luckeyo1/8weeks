import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getAuthUser } from "@/features/auth/service";
import { isKakaoEnabled } from "@/features/auth/kakao";
import { KakaoLoginButton } from "@/features/auth/KakaoLoginButton";
import { Button } from "@/components/ui/Button";
import { PromoVideo } from "@/features/landing/PromoVideo";

/**
 * 서비스 소개 랜딩 (색인 허용).
 * 지금 있는 기능만 소개한다 — 지어낸 사용자 수·후기·순위는 넣지 않는다(README 원칙).
 * 예시 화면은 실제 화면과 같은 스타일로 HTML 로 그리고 "예시 화면"이라고 밝힌다.
 */
export const metadata: Metadata = {
  title: { absolute: "기도 동행 — 기도제목을 다음 만남까지 함께 품어요" },
  description:
    "기도제목을 나누고 매일 함께 기억해요. 목장·셀 기도방, 오늘의 말씀, 성경 읽기·소리로 듣기·하이라이트까지. 무료, 설치 없이, 초대한 사람만 보는 비공개.",
};

const TRUST = ["무료", "설치 없이 바로", "광고·피드 없음", "초대한 사람만 보는 비공개"];

const STEPS = [
  {
    img: "/illust/share.png",
    title: "기도제목을 나눠요",
    body: "마음을 적고, 링크·QR이나 기도방으로 원하는 사람에게만 전해요.",
  },
  {
    img: "/illust/remember.png",
    title: "매일 함께 기억해요",
    body: "오늘 함께 기도할 사람을 확인하고, 기도한 뒤 가볍게 체크해요. 정한 시간에 알림도 와요.",
  },
  {
    img: "/illust/continue.png",
    title: "다음 만남을 이어가요",
    body: "기간이 끝나면 변화와 응답을 나누고, 다시 만났을 때 그 이후를 물어봐요.",
  },
];

const WORD_FEATURES = [
  {
    icon: "M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3L4.9 4.9M19.1 19.1l-1.4-1.4M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4M12 16a4 4 0 100-8 4 4 0 000 8z",
    title: "오늘의 말씀",
    body: "날마다 바뀌는 한 구절로 하루를 열어요.",
  },
  {
    icon: "M4 5.5A1.5 1.5 0 015.5 4H11v15H5.5A1.5 1.5 0 004 20.5zM20 5.5A1.5 1.5 0 0018.5 4H13v15h5.5a1.5 1.5 0 011.5 1.5z",
    title: "성경 읽기",
    body: "66권 전체. 읽은 곳을 기록하고 통독 현황을 봐요. 순서도 속도도 자유예요.",
  },
  {
    icon: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11",
    title: "소리로 듣기",
    body: "출퇴근길엔 들으면서. 읽는 절을 따라가고 속도와 목소리를 골라요.",
  },
  {
    icon: "M4 20h4l10-10-4-4L4 16zM13.5 6.5l4 4",
    title: "하이라이트",
    body: "마음에 남는 절에 색을 칠하고 한곳에 모아 다시 봐요.",
  },
];

const HABITS = [
  {
    title: "매일 알림",
    body: "정한 시간에 하루 한 번. 잠금화면에는 기도 내용이 보이지 않아요.",
  },
  {
    title: "PC 작은 창",
    body: "일하는 동안 화면 한쪽에 오늘의 말씀과 남은 기도를 띄워 둬요. (PC 크롬·엣지)",
  },
  {
    title: "홈 화면에 추가",
    body: "설치 없이 브라우저에서 바로. 홈 화면에 추가하면 앱처럼 열려요.",
  },
];

const PRINCIPLES = [
  { title: "사람이 먼저예요", body: "기도제목 개수보다 함께 기도할 사람이 먼저 보여요." },
  {
    title: "비교하지 않아요",
    body: "좋아요·팔로워·피드, 누가 몇 번 기도했는지 같은 숫자가 없어요.",
  },
  {
    title: "초대받은 사람만",
    body: "기도제목은 비공개예요. 링크를 받은 사람과 기도방 사람에게만 보이고, 검색에도 나오지 않아요.",
  },
  { title: "꼭 필요한 정보만", body: "이메일 없이 아이디로, 또는 카카오로 가입해요." },
];

const FAQ = [
  { q: "무료인가요?", a: "네, 무료예요. 광고도 없어요." },
  {
    q: "앱을 설치해야 하나요?",
    a: "아니요. 휴대폰·PC 브라우저에서 바로 쓸 수 있어요. 홈 화면에 추가하면 앱처럼 열려요.",
  },
  {
    q: "기도제목은 누가 볼 수 있나요?",
    a: "내가 링크·QR을 보낸 사람, 또는 기도제목을 올린 기도방에 들어온 사람만 볼 수 있어요.",
  },
  {
    q: "목장·셀 전체가 함께 쓰려면요?",
    a: "기도방을 만들고 초대 링크를 단톡방에 보내 주세요. 들어온 사람은 각자 기도제목을 올리고 서로 함께 기도해요.",
  },
  {
    q: "성경은 어떤 번역인가요?",
    a: "성경전서 개역한글판(대한성서공회)이에요. 저작권 보호기간이 끝난 본문을 고치지 않고 그대로 실었어요.",
  },
];

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={className ?? "h-5 w-5"}>
      <path d={d} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <span aria-hidden className="mt-0.5 text-primary">
      ✓
    </span>
  );
}

/** 섹션 머리: 작은 꼬리표 + 제목 + 설명 */
function SectionHead({ eyebrow, title, body }: { eyebrow: string; title: React.ReactNode; body?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold text-primary">{eyebrow}</span>
      <h2 className="text-[22px] font-bold leading-snug text-ink">{title}</h2>
      {body && <p className="text-[15px] leading-relaxed text-ink-soft">{body}</p>}
    </div>
  );
}

/** 예시 화면 틀 (실제 화면과 같은 스타일) */
function MockFrame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <figure className="flex flex-col gap-2">
      <div
        aria-hidden
        className="rounded-[22px] border border-line bg-canvas p-3 shadow-pop"
      >
        {children}
      </div>
      <figcaption className="text-center text-[12px] text-ink-soft/80">{label}</figcaption>
    </figure>
  );
}

function RoomMock() {
  return (
    <MockFrame label="예시 화면 · 기도방">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between px-1 pt-1">
          <p className="text-[15px] font-bold text-ink">사랑 목장</p>
          <span className="rounded-pill bg-primary px-3 py-1 text-[12px] font-semibold text-white">
            기도제목 올리기
          </span>
        </div>
        <div className="flex flex-wrap gap-1 px-1">
          {["민지 (방장)", "현우", "서연", "준호", "나"].map((n) => (
            <span key={n} className="rounded-pill border border-line bg-surface px-2 py-0.5 text-[11px] text-ink">
              {n}
            </span>
          ))}
        </div>
        <div className="card flex flex-col gap-2 p-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-soft text-[12px] font-semibold text-primary">
              민
            </span>
            <span className="flex-1 text-[13px] font-semibold text-ink">민지</span>
            <span className="rounded-pill border border-line px-2 text-[11px] text-ink-soft">D-5</span>
          </div>
          <p className="text-[13px] font-medium text-ink">이번 주 이사가 순조롭게 끝나도록</p>
          <span className="flex h-9 items-center justify-center rounded-card bg-primary text-[13px] font-semibold text-white">
            🙏 오늘 함께 기도했어요
          </span>
        </div>
        <div className="card flex flex-col gap-2 p-3 opacity-70">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-soft text-[12px] font-semibold text-primary">
              현
            </span>
            <span className="flex-1 text-[13px] font-semibold text-ink">현우</span>
            <span className="rounded-pill border border-line px-2 text-[11px] text-ink-soft">D-12</span>
          </div>
          <p className="text-[13px] font-medium text-ink">아버지 수술 회복을 위해</p>
          <span className="flex h-9 items-center justify-center rounded-card bg-primary-soft text-[13px] font-semibold text-primary">
            ✓ 오늘 함께 기도했습니다.
          </span>
        </div>
      </div>
    </MockFrame>
  );
}

function ReaderMock() {
  return (
    <MockFrame label="예시 화면 · 성경 읽기 (하이라이트·소리로 듣기)">
      <div className="flex flex-col gap-2 px-1 pt-1 text-[14px] leading-[1.8] text-ink">
        <p className="text-[15px] font-bold">시편 23편</p>
        <p className="rounded-lg bg-[#FBEFB6] px-1.5">
          <sup className="mr-1 text-[0.62em] font-semibold text-primary">1</sup>
          여호와는 나의 목자시니 내가 부족함이 없으리로다
        </p>
        <p className="rounded-lg bg-primary/15 px-1.5 shadow-[inset_3px_0_0_#6E7D66]">
          <sup className="mr-1 text-[0.62em] font-semibold text-primary">2</sup>
          그가 나를 푸른 초장에 누이시며 쉴만한 물 가으로 인도하시는도다
        </p>
        <p className="px-1.5">
          <sup className="mr-1 text-[0.62em] font-semibold text-primary">3</sup>
          내 영혼을 소생시키시고 자기 이름을 위하여 의의 길로 인도하시는도다
        </p>
        <div className="card mt-1 flex items-center gap-2 p-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
              <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="flex-1 text-[13px]">
            <span className="font-semibold">2절</span> <span className="text-ink-soft">/ 6 · 읽는 중</span>
          </span>
          <span className="rounded-pill border border-line px-2 text-[12px] font-semibold">1.0배</span>
        </div>
      </div>
    </MockFrame>
  );
}

export default async function LandingPage() {
  const [user, kakao] = await Promise.all([getAuthUser(), isKakaoEnabled()]);
  const ctaHref = user ? "/home" : "/signup";

  const primaryCta = user ? (
    <Link href="/home">
      <Button size="lg" fullWidth>
        홈으로
      </Button>
    </Link>
  ) : kakao ? (
    <div className="flex flex-col gap-2">
      <KakaoLoginButton returnUrl="/home" />
      <Link href="/signup">
        <Button variant="secondary" size="lg" fullWidth>
          아이디로 시작하기
        </Button>
      </Link>
    </div>
  ) : (
    <Link href="/signup">
      <Button size="lg" fullWidth>
        무료로 시작하기
      </Button>
    </Link>
  );

  return (
    <main className="app-shell">
      <div className="flex flex-1 flex-col px-6 pb-20 pt-8">
        {/* 브랜드 */}
        <header className="mb-8 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Image src="/icons/icon-192.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
            <span className="text-lg font-bold text-ink">기도 동행</span>
          </span>
          {!user && (
            <Link href="/login" className="rounded-pill px-3 py-1.5 text-sm font-medium text-ink-soft hover:bg-line/50 hover:text-ink">
              로그인
            </Link>
          )}
        </header>

        {/* Hero */}
        <section className="flex flex-col gap-4">
          <span className="inline-flex w-fit items-center rounded-pill bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
            목장 · 셀 · 가족과 함께
          </span>
          <h1 className="text-[28px] font-bold leading-snug text-ink">
            한 번 나눈 기도제목을,
            <br />
            다음 만남까지 함께 품어요.
          </h1>
          <p className="text-[15px] leading-relaxed text-ink-soft">
            기도제목을 나누고 매일 함께 기억해요. 오늘의 말씀과 성경 읽기, 소리로 듣기까지 한곳에서.
          </p>
          <div className="mt-2 flex flex-col gap-2">
            {primaryCta}
            {!user && (
              <Link href="/demo" className="py-1.5 text-center text-sm font-medium text-primary hover:underline">
                가입 전에 먼저 체험해보기 ›
              </Link>
            )}
          </div>
          {/* 시작 전 망설임(비용·설치·부담·개인정보)을 줄이는 안심 문구 */}
          <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
            {TRUST.map((t) => (
              <li key={t} className="flex items-center gap-1">
                <Check />
                {t}
              </li>
            ))}
          </ul>
        </section>

        {/* 히어로 일러스트 */}
        <section aria-hidden className="my-8">
          <Image src="/hero.png" alt="" width={1000} height={563} priority className="h-auto w-full" />
        </section>

        {/* 소개 영상: 누르면 재생 (누르기 전에는 영상을 받지 않는다) */}
        <section className="mb-14 flex flex-col gap-5" aria-labelledby="preview-heading">
          <SectionHead
            eyebrow="미리 보기"
            title={<span id="preview-heading">40초 만에 둘러보기</span>}
            body="기도제목을 나누고, 함께 기도하고, 말씀까지. 실제 화면으로 보여드려요."
          />
          <figure className="flex flex-col gap-2">
            <PromoVideo />
            <figcaption className="text-center text-[12px] leading-relaxed text-ink-soft/80">
              화면 속 이름과 내용은 예시예요
              <br />
              음악·효과음: Denis-Pavlov-Music, Universfield, Vadim_Makes_Sound (Pixabay)
            </figcaption>
          </figure>
        </section>

        {/* 작동 방식 */}
        <section className="flex flex-col gap-4" aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-lg font-bold text-ink">
            이렇게 함께해요
          </h2>
          <ol className="flex flex-col gap-3">
            {STEPS.map((s) => (
              <li key={s.img} className="card flex items-center gap-4 p-4">
                <Image src={s.img} alt="" width={72} height={72} className="h-16 w-16 shrink-0 object-contain" />
                <div>
                  <p className="font-semibold text-ink">{s.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 기도방 */}
        <section className="mt-14 flex flex-col gap-5" aria-labelledby="rooms-heading">
          <SectionHead
            eyebrow="기도방"
            title={
              <span id="rooms-heading">
                목장·셀은
                <br />
                기도방 하나로 함께해요
              </span>
            }
            body="초대 링크 한 번이면 모두 들어와요. 각자 기도제목을 올리면 방 사람 모두의 홈에 뜨고, 매일 서로를 위해 기도해요."
          />
          <RoomMock />
          <ul className="flex flex-col gap-2 text-[14px] text-ink">
            <li className="flex gap-2">
              <Check />
              방 사람에게만 보여요. 들어오기 전에는 방 안을 볼 수 없어요.
            </li>
            <li className="flex gap-2">
              <Check />
              댓글·채팅 없이, 기도와 응답 소식만 조용히 나눠요.
            </li>
            <li className="flex gap-2">
              <Check />
              방장이 초대 링크와 사람을 관리하고, 모임이 끝나면 방을 닫아요.
            </li>
          </ul>
        </section>

        {/* 말씀 */}
        <section className="mt-14 flex flex-col gap-5" aria-labelledby="word-heading">
          <SectionHead
            eyebrow="말씀과 함께"
            title={<span id="word-heading">기도하며, 말씀도 곁에</span>}
            body="오늘의 말씀부터 성경 전체 읽기까지. 읽어도, 들어도 좋아요."
          />
          <ul className="grid grid-cols-2 gap-3">
            {WORD_FEATURES.map((f) => (
              <li key={f.title} className="card flex flex-col gap-2 p-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Icon d={f.icon} />
                </span>
                <p className="font-semibold text-ink">{f.title}</p>
                <p className="text-[13px] leading-relaxed text-ink-soft">{f.body}</p>
              </li>
            ))}
          </ul>
          <ReaderMock />
          <p className="text-center text-[12px] text-ink-soft/80">본문: 성경전서 개역한글판 (대한성서공회)</p>
        </section>

        {/* 습관 */}
        <section className="mt-14 flex flex-col gap-4" aria-labelledby="habit-heading">
          <SectionHead eyebrow="잊지 않게" title={<span id="habit-heading">부담 없이 매일 이어가요</span>} />
          <ul className="flex flex-col gap-3">
            {HABITS.map((h) => (
              <li key={h.title} className="card p-4">
                <p className="font-semibold text-ink">{h.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{h.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 원칙 */}
        <section className="mt-14 flex flex-col gap-4" aria-labelledby="principle-heading">
          <SectionHead eyebrow="우리의 약속" title={<span id="principle-heading">조용하고 안전하게</span>} />
          <ul className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <li key={p.title} className="rounded-card bg-primary-soft/50 p-4">
                <p className="font-semibold text-ink">{p.title}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{p.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 자주 묻는 질문 */}
        <section className="mt-14 flex flex-col gap-3" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-lg font-bold text-ink">
            자주 묻는 질문
          </h2>
          <div className="card divide-y divide-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-4">
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 py-3 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden className="text-ink-soft transition-transform group-open:rotate-90">
                    ›
                  </span>
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 마무리 CTA */}
        <section className="mt-12 flex flex-col items-center gap-4 rounded-card bg-primary-soft/60 px-6 py-10 text-center">
          <p className="text-lg font-bold text-ink">
            함께 기도했으면 하는 마음을
            <br />
            나눠보세요.
          </p>
          <Link href={ctaHref} className="w-full max-w-xs">
            <Button size="lg" fullWidth>
              {user ? "홈으로" : "무료로 시작하기"}
            </Button>
          </Link>
          {!user && (
            <Link href="/login" className="text-sm text-ink-soft hover:text-ink">
              이미 계정이 있어요 · 로그인
            </Link>
          )}
        </section>

        {/* 푸터 */}
        <footer className="mt-12 flex flex-col items-center gap-2 border-t border-line pt-6 text-center">
          <nav className="flex items-center gap-3 text-[13px] text-ink-soft">
            <Link href="/privacy" className="hover:text-ink">
              개인정보 처리방침
            </Link>
            <span aria-hidden className="text-line">
              ·
            </span>
            <Link href="/terms" className="hover:text-ink">
              이용약관
            </Link>
          </nav>
          <p className="text-[12px] text-ink-soft/70">기도 동행</p>
        </footer>
      </div>
    </main>
  );
}
