import Link from "next/link";
import type { ReactNode } from "react";
import { sectionPadding } from "../ui";

// 7구역 자주 묻는 질문(design-landing.md 3장 7구역).
// 취소 항목은 맨 끝에 둔다. 답 안의 "신청 취소 화면"은 /cancel로 가는 링크다.
const FAQS: { question: string; answer: ReactNode }[] = [
  {
    question: "진단은 어디서 하나요?",
    answer:
      "천지문 앱에서 진행해요. 신청 뒤 회차 날짜까지 앱을 설치하고 신청할 때 적은 이메일과 같은 이메일로 가입해 주세요.",
  },
  { question: "비용이 드나요?", answer: "이 진단은 무료예요." },
  {
    question: "80분을 꼭 한 번에 풀어야 하나요?",
    answer:
      "실제 수능과 같은 조건에서 읽기를 보기 위한 진단이라 중간에 멈추지 않고 한 번에 진행하는 것을 권해요.",
  },
  {
    question: "정원이 차면 어떻게 되나요?",
    answer: "그 회차는 고를 수 없어요. 남은 자리가 있는 다른 회차를 골라 주세요.",
  },
  {
    question: "고3도 신청할 수 있나요?",
    answer: "네. 신청할 때 고1, 고2, 고3 중에서 고를 수 있어요. 세 회차 모두 같은 방식으로 진행해요.",
  },
  {
    question: "리포트가 이해도까지 알려 주나요?",
    answer: "아니요. 리포트는 어떤 문단을 얼마나 읽었는지를 보여 줘요. 이해했는지까지는 알려 주지 않아요.",
  },
  {
    question: "회차를 바꾸거나 신청을 취소할 수 있나요?",
    answer: (
      <>
        신청 기간(2027년 1월 6일)까지는{" "}
        <Link href="/cancel" className="font-bold text-ink underline underline-offset-4">
          신청 취소 화면
        </Link>
        에서 취소할 수 있어요. 신청 완료 화면에 나오는 신청 번호와 신청할 때 쓴 이메일이 필요해요. 회차를 바꾸려면 취소하고
        다시 신청해 주세요. 그 사이에 자리가 찰 수 있어요.
      </>
    ),
  },
];

export function FaqSection() {
  return (
    <section className="bg-surface-band">
      <div className={`mx-auto w-full max-w-[760px] px-6 ${sectionPadding}`}>
        <h2 className="mb-8 text-display-m">자주 묻는 질문</h2>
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
