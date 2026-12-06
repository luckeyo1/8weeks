import { test, expect } from "@playwright/test";

/**
 * 백엔드(로그인) 없이 검증 가능한 공개 흐름.
 * QA Scenario 11(존재하지 않는 shareToken)의 일부와 랜딩/로그인 진입을 커버.
 */

test("랜딩 페이지가 히어로와 CTA를 보여준다 (명세 61)", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /다음 만남까지 함께 품어요/ }),
  ).toBeVisible();
  // 히어로와 맨 아래에 같은 시작 버튼이 있다 (카카오가 켜져 있으면 히어로는 "아이디로 시작하기")
  await expect(page.getByRole("link", { name: /시작하기/ }).first()).toBeVisible();
  // 지금 있는 기능 소개 (기도방·말씀)
  await expect(page.getByRole("heading", { name: /기도방 하나로/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /말씀도 곁에/ })).toBeVisible();
  // 소개 영상: 누르기 전에는 커버만 보이고 영상은 받지 않는다
  await expect(page.getByRole("heading", { name: "40초 만에 둘러보기" })).toBeVisible();
  const video = page.locator('video[src="/video/promo.mp4"]');
  await expect(video).toHaveAttribute("poster", "/video/promo-poster.jpg");
  await expect(video).toHaveAttribute("preload", "none");
  await expect(page.getByRole("button", { name: /소개 영상 재생/ })).toBeVisible();
});

test("시작하기 → 가입 화면 (아이디/비밀번호)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /시작하기/ }).first().click();
  await expect(page).toHaveURL(/\/signup/);
  await expect(page.getByLabel("아이디")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "비밀번호" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "내 기도 동행 시작하기" }),
  ).toBeVisible();
});

test("로그인 화면 → 가입 화면 이동", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel("아이디")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "비밀번호" })).toBeVisible();
  await expect(page.getByRole("button", { name: "로그인", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "가입하기" }).click();
  await expect(page).toHaveURL(/\/signup/);
});

test("잘못된 초대 토큰은 서비스 스타일 안내를 보여준다 (명세 79)", async ({
  page,
}) => {
  await page.goto("/join/!!invalid!!");
  await expect(page.getByText("유효하지 않은 기도 초대예요.")).toBeVisible();
  await expect(page.getByRole("link", { name: "처음으로" })).toBeVisible();
});

test("보호된 페이지(홈)는 비로그인 시 로그인으로 보낸다", async ({ page }) => {
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login/);
});
