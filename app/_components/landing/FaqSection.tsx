import Link from "next/link";
import type { ReactNode } from "react";
import { sectionPadding } from "../ui";

// 7구역 자주 묻는 질문(design-landing.md 3장 7구역).
// 취소 항목은 맨 끝에 둔다. 답 안의 "신청 취소 화면"은 /cancel로 가는 링크다.
const FAQS: { question: string; answer: ReactNode }[] = [
  {
    question: "진단은 어디서 하나요?",
    answer:
      "천지문 앱에서 진단을 받아요. 신청한 회차 날짜 전까지 앱을 설치하고, 신청할 때 적은 이메일 주소로 가입해 주세요.",
  },
  { question: "비용이 드나요?", answer: "이 진단은 무료예요." },
  {
    question: "80분을 꼭 한 번에 풀어야 하나요?",
    answer:
      "실제 수능과 같은 조건에서 지문을 읽고 문제를 푸는 모습을 확인하는 진단이에요. 중간에 멈추지 말고 80분 동안 한 번에 풀어 주세요.",
  },
  {
    question: "정원이 차면 어떻게 되나요?",
    answer: "그 회차는 고를 수 없어요. 남은 자리가 있는 다른 회차를 골라 주세요.",
  },
  {
    question: "어떤 학년이 신청할 수 있나요?",
    answer: "2027년에 고1, 고2, 고3이 되는 학생이라면 신청할 수 있어요. 만 14세 미만은 신청할 수 없어요.",
  },
  {
    question: "리포트가 이해도까지 알려 주나요?",
    answer: "아니요. 어떤 문단을 얼마나 읽었는지는 보여 주지만, 내용을 이해했는지는 알 수 없어요.",
  },
  {
    // 카메라를 쓰는 진단이라 영상이 남는지 걱정할 수 있다. 천지문 이용약관 제6조 제2항, 제3항으로 확인한 사실만 쓴다(D77).
    question: "카메라 영상이 저장되나요?",
    answer:
      "아니요. 시선을 읽는 데만 쓰고 영상과 얼굴 사진은 저장하지 않아요. 리포트를 받으려면 앱에서 카메라 사용을 허용해 주세요.",
  },
  {
    question: "회차를 바꾸거나 신청을 취소할 수 있나요?",
    // 신청 완료 화면의 "취소하려면" 상자와 같은 두 블록 모양이다. 핵심 문장 아래에 덧붙임을 작은 회색 글씨로 둔다(12-08 사용자 요청).
    answer: (
      <span className="flex flex-col gap-3">
        <span className="block text-ink">
          2027년 1월 6일까지는{" "}
          <Link href="/cancel" className="font-bold text-ink underline underline-offset-4">
            신청 취소 화면
          </Link>
          에서 취소할 수 있어요.
          <span className="block text-caption text-ink-muted">
            신청 완료 화면에 나온 신청 번호와 신청할 때 적은 이메일 주소가 필요해요.
          </span>
        </span>
        <span className="block text-ink">
          회차를 바꾸려면 먼저 취소한 뒤 다시 신청해 주세요.
          <span className="block text-caption text-ink-muted">다시 신청하는 사이에 자리가 찰 수 있어요.</span>
        </span>
      </span>
    ),
  },
];

export function FaqSection() {
  return (
    <section aria-labelledby="faq-heading" className="bg-surface-band">
      <div className={`mx-auto w-full max-w-[760px] px-6 ${sectionPadding}`}>
        <h2 id="faq-heading" className="mb-8 text-display-m">자주 묻는 질문</h2>
        <dl className="flex flex-col gap-3">
          {FAQS.map((faq) => (
            <div key={faq.question} className="rounded-m bg-surface-card p-6">
              <dt className="mb-2 text-title-m">{faq.question}</dt>
              <dd className="text-body-m text-ink-muted">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
