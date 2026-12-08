import type { Metadata } from "next";
// Pretendard(SIL OFL 1.1). 글자 범위별로 나뉜 파일이라 화면에 나온 글자가 든 조각만 내려받는다.
// 빌드할 때 파일이 이 사이트 주소로 함께 나가므로 바깥 글꼴 서버를 부르지 않는다.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const TITLE = "1월 겨울방학 비문학 실전 진단 | 천지문";
// 첫 화면 작은 설명과 같은 문장을 쓴다. 첫 화면 문장을 바꾸면 함께 바꾼다.
// D12 원문에서 여러 번 바뀐 문장이다. 바뀐 순서는 decisions.md D12의 덧붙임에 있다(마지막은 이슈 #196, 12-08 사용자 결정).
const DESCRIPTION =
  "시선추적 학습 앱 천지문으로 수능과 같은 80분 동안 비문학 지문을 풀고, 문제마다 정답의 근거가 되는 문단을 실제로 읽었는지 확인해요.";

export const metadata: Metadata = {
  // 공유 미리보기 이미지 주소를 완전한 주소로 만들 때 앞에 붙는 운영 주소
  metadataBase: new URL("https://cheonjimun-event-three.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "ko_KR",
    siteName: "천지문",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
