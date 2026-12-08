"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Applied } from "./apply-data";
import appStoreBadge from "./store-badges/app-store-ko.svg";
import googlePlayBadge from "./store-badges/google-play-ko.png";
import { sessionWithTime } from "./schedule-data";

// 천지문 앱 주소. 구글 플레이는 과제 메일이 준 주소, 앱스토어는 사용자가 확인한 주소다(12-08).
// 기기를 가려내지 않고 둘 다 보여 준다. 신청한 기기와 진단받을 기기가 다를 수 있다.
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=camp.visual.cheonjimun&gl=kr";
export const APP_STORE_URL = "https://apps.apple.com/kr/app/%EC%B2%9C%EC%A7%80%EB%AC%B8/id6813396026";
// 배지는 두 회사의 한국어 공식 파일을 색과 모양을 바꾸지 않고 쓴다(12-08 사용자 결정, 뱅크샐러드 방식).
// - 구글: https://play.google.com/intl/en_us/badges/static/images/badges/ko_badge_web_generic.png
//   그림 위아래에 투명한 띠(250px 중 29px씩)가 있어서, 보이는 배지 높이가 40px이 되게 52px로 그리고 띠만큼 겹친다.
// - 애플: https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/ko-kr (높이 40px 원본)
// 두 배지의 보이는 높이를 40px로 맞춘다(구글 규칙: 다른 스토어 배지와 같거나 크게).
const STORE_LINKS = [
  { href: PLAY_STORE_URL, label: "구글 플레이에서 천지문 받기", badge: googlePlayBadge, width: 134, height: 52, bleed: true },
  { href: APP_STORE_URL, label: "앱스토어에서 천지문 받기", badge: appStoreBadge, width: 130, height: 40, bleed: false },
] as const;

// "복사했어요"를 보여 주는 시간. 다 지나면 "번호 복사하기"로 돌아온다.
export const COPIED_MS = 2000;
const COPY_FAILED_MESSAGE = "복사하지 못했어요. 번호를 길게 누르거나 끌어서 직접 복사해 주세요.";

type CopyState = "idle" | "copied" | "failed";

// 신청 완료 화면(design-landing.md 3장 "신청 완료 화면"). 6구역 폼 자리에 나온다.
// 번호를 브라우저에 저장하지 않는다(D48). 그래서 이 화면을 닫으면 번호를 다시 볼 수 없고, 안내 문장이 그 한계를 알린다(D38).
export function ApplyDone({ applied }: { applied: Applied }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copy, setCopy] = useState<CopyState>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const session = sessionWithTime(applied.sessionId);

  // 폼이 사라지고 이 화면으로 바뀐 것을 화면 읽기 프로그램과 글쇠 사용자에게 알리려고 제목으로 초점을 옮긴다
  useEffect(() => {
    headingRef.current?.focus();
    return () => clearTimeout(timerRef.current);
  }, []);

  async function copyNumber() {
    clearTimeout(timerRef.current);
    try {
      // 보안 연결이 아니면 navigator.clipboard가 없다. 그때도 실패 안내를 보여 준다.
      if (!navigator.clipboard) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(applied.applicationId);
      setCopy("copied");
      timerRef.current = setTimeout(() => setCopy("idle"), COPIED_MS);
    } catch {
      setCopy("failed");
    }
  }

  const copied = copy === "copied";

  return (
    <div>
      <p className="mb-5 inline-flex items-center rounded-pill bg-read-surface px-4 py-2 text-caption font-bold text-read-ink">
        신청 완료
      </p>
      <h2 ref={headingRef} tabIndex={-1} className="mb-3 text-display-m">
        신청이 끝났어요
      </h2>
      <p className="mb-8 text-body-m text-ink-muted">{session} 회차로 신청했어요.</p>

      <div className="mb-6 rounded-l bg-surface-band px-6 py-7">
        <p className="mb-2 text-label">신청 번호</p>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          {/* 버튼 없이도 직접 골라 복사할 수 있게 글자로 둔다 */}
          <p className="min-w-0 flex-[1_1_320px] text-[clamp(18px,2vw,22px)] leading-normal font-black break-all select-all">
            {applied.applicationId}
          </p>
          {/* 글자만 잠깐 바뀌고 버튼은 그대로 둔다. 버튼이 사라지면 글쇠 사용자의 초점도 사라진다.
              transition-colors는 outline-color까지 움직여 초점 테두리가 늦게 나타나므로 바뀌는 속성만 적는다(9장).
              두 상태의 글을 같은 칸(grid 한 칸)에 겹쳐 두고 지금 아닌 쪽은 숨긴다. 버튼 너비가 긴 쪽에 맞춰 늘 같아서,
              눌러도 옆 신청 번호가 꺾이는 자리가 움직이지 않는다(이슈 #180). 숨긴 쪽은 버튼 이름에도 들어가지 않는다. */}
          <button
            type="button"
            onClick={copyNumber}
            className={`inline-grid min-h-11 flex-none place-items-center rounded-pill border px-4.5 text-label transition-[color,background-color,border-color,transform] duration-(--motion-fast) ease-(--motion-ease) ${
              copied
                ? "border-read-ink bg-read-surface text-read-ink"
                : "border-line-field-strong bg-surface-page text-ink active:scale-[0.98]"
            }`}
          >
            <span
              aria-hidden={copied ? true : undefined}
              className={`col-start-1 row-start-1 inline-flex items-center gap-1.5 ${copied ? "invisible" : ""}`}
            >
              <CopyIcon />
              번호 복사하기
            </span>
            <span
              aria-hidden={copied ? undefined : true}
              className={`col-start-1 row-start-1 inline-flex items-center gap-1.5 ${copied ? "" : "invisible"}`}
            >
              <CheckIcon />
              복사했어요
            </span>
          </button>
        </div>
        {/* 바뀐 글자를 화면 읽기 프로그램에 알리는 자리. 버튼 이름이 바뀐 것만으로는 읽어 주지 않는 프로그램이 있다. */}
        <p role="status" className="sr-only">
          {copied ? "복사했어요" : ""}
        </p>
        {copy === "failed" && (
          <p role="alert" className="mb-3 rounded-m bg-unread-surface px-4 py-3.5 text-caption text-ink">
            {COPY_FAILED_MESSAGE}
          </p>
        )}
        <p className="text-caption text-ink-muted">
          신청을 취소할 때 이 번호가 필요해요. 신청 번호를 이메일로 보내 드리지 않으니, 이 화면을 닫거나 새로 고치기 전에 적어
          두세요.
        </p>
      </div>

      <div className="mb-8 rounded-l border border-line p-6">
        <h3 className="mb-3 text-label">취소하려면</h3>
        {/* 블록마다 핵심 문장 아래에 덧붙이는 문장을 작은 회색 글씨로 둔다. 취소 완료 화면과 같은 방식이다.
            한 블록은 한 문단(p)이라 화면 읽기 프로그램이 핵심과 덧붙임을 이어서 읽는다(12-08 사용자 요청).
            덧붙임을 block으로 둔다. 줄바꿈(br)과 글자 안 span으로 두면 덧붙임이 두 줄로 꺾일 때 줄 간격이 큰 글씨 기준으로 벌어진다. */}
        <div className="mb-4 flex flex-col gap-3">
          <p className="text-body-s text-ink">
            2027년 1월 6일까지 신청 취소 화면에서 취소할 수 있어요.
            <span className="block text-caption text-ink-muted">신청 번호와 신청할 때 적은 이메일 주소가 필요해요.</span>
          </p>
          <p className="text-body-s text-ink">
            회차를 바꾸려면 먼저 취소한 뒤 다시 신청해 주세요.
            <span className="block text-caption text-ink-muted">다시 신청하는 사이에 자리가 찰 수 있어요.</span>
          </p>
        </div>
        <Link href="/cancel" className="inline-flex min-h-11 items-center rounded-s text-label underline underline-offset-4">
          신청 취소 화면 열기
        </Link>
      </div>

      <h3 className="mb-4 text-title-l">회차 날짜까지 할 일</h3>
      <ol className="flex list-decimal flex-col gap-3 pl-5 text-body-m text-ink-muted">
        {/* 새 탭으로 연다. 번호를 브라우저에 저장하지 않아서(D48) 같은 탭으로 떠났다가 뒤로 오면 번호가 사라졌다
            (12-08 빌드한 앱에서 확인). 새 탭이라는 것은 화면 읽기 프로그램에 알린다.
            링크 글자는 한 줄로 묶는다. 360px에서 "천지문 / 받기"로 갈라졌다. */}
        <li>
          천지문 앱을 설치해요.
          {/* 배지와 아래 문구를 한 링크로 묶는다. 배지는 alt=""로 두고 링크 이름은 문구 하나만 읽힌다.
              배지 둘레 여백은 배지 높이의 4분의 1(10px) 이상 둔다(구글 규칙). */}
          <span className="mt-3 flex flex-wrap gap-x-6 gap-y-4">
            {STORE_LINKS.map((store) => (
              <a
                key={store.href}
                href={store.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-start gap-1.5 rounded-s"
              >
                <Image
                  src={store.badge}
                  alt=""
                  width={store.width}
                  height={store.height}
                  unoptimized
                  className={store.bleed ? "-my-1.5 h-[52px] w-auto" : "h-10 w-auto"}
                />
                <span className="text-caption text-ink-muted">
                  {store.label}
                  <span className="sr-only">(새 창으로 열림)</span>
                </span>
              </a>
            ))}
          </span>
        </li>
        <li>
          신청할 때 적은 이메일과 <strong className="font-bold text-ink">같은 이메일</strong>로 가입해요.
        </li>
        <li>{session}에 천지문 앱에서 80분 동안 진단을 받아요.</li>
      </ol>
    </div>
  );
}

function CopyIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="5.2" y="5.2" width="8.3" height="8.3" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M10.8 2.5H3.4a.9.9 0 0 0-.9.9v7.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3 8.5l3.2 3.2L13 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
