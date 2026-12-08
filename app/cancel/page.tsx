import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Fragment, Suspense } from "react";
import { getApplicationPeriodStatus } from "@/lib/applications/service";
import { CancelFlow } from "../_components/cancel/CancelFlow";
import { CancelHeader } from "../_components/cancel/CancelHeader";
import { cancelPeriodNotice } from "../_components/cancel/cancel-data";
import { buttonClass } from "../_components/form-fields";
import { SiteFooter } from "../_components/landing/SiteFooter";

export const metadata: Metadata = {
  title: "신청 취소 | 천지문",
  // 신청 번호와 이메일을 넣는 화면이라 검색에 나올 필요가 없다
  robots: { index: false },
};

// 신청 취소 화면(D36). 랜딩페이지와 다른 주소다.
export default function CancelPage() {
  return (
    <>
      <CancelHeader />
      <main className="mx-auto w-full max-w-[620px] px-6 py-16">
        {/* 신청 기간은 요청마다 다시 읽는다. Suspense 안에서 connection()을 기다려야 빌드 때 값으로 굳지 않는다(D31). */}
        <Suspense fallback={null}>
          <LiveCancel />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function LiveCancel() {
  await connection();
  const notice = cancelPeriodNotice(getApplicationPeriodStatus(new Date()));
  if (!notice) return <CancelFlow />;

  // 신청 기간 밖이면 폼 대신 제목, 안내, 버튼 세 줄만 보여 준다(D28, D55)
  return (
    <>
      <h1 className="mb-3 text-display-m">{notice.title}</h1>
      <p className="mb-7 text-body-m text-ink-muted">
        {notice.lines.map((line, index) => (
          <Fragment key={line}>
            {index > 0 && <br />}
            {line}
          </Fragment>
        ))}
      </p>
      <Link href="/" className={`${buttonClass("brand", "idle")} w-auto! px-7`}>
        신청 페이지 보기
      </Link>
    </>
  );
}
