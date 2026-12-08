import { connection } from "next/server";
import { errorResponse } from "@/lib/applications/errors";
import { applicationService, getApplicationPeriodStatus } from "@/lib/applications/service";

// GET /api/sessions: 신청 기간 판정과 회차마다 남은 자리를 돌려준다(D67).
// 화면이 처음 그린 값이 캐시로 굳어도, 이 응답으로 요청 때마다 새 값을 받게 하려고 만들었다.
// 응답 모양은 프론트엔드와 맞췄다(12-07). remaining은 countRemainingSeats()의 모양 그대로다.
//
// 캐시되지 않게 두 가지를 한다.
// 1. connection()을 먼저 기다린다. cacheComponents가 켜져 있으면 GET은 요청 때 값을 읽지 않는 한
//    빌드 때 미리 그려져 값이 굳는다(Next.js 문서 route-handlers.md). 12-07에 재 보니 connection()과 new Date()를
//    둘 다 빼면 빌드 표가 ○(Static)이 되고 응답이 {"2027-01-09":30,...}로 굳었다. 지금은 new Date()만으로도
//    ƒ(Dynamic)가 되지만, 나중에 기간 판정을 옮기거나 빼도 굳지 않게 connection()을 둔다.
// 2. Cache-Control: no-store를 붙여 Vercel과 브라우저가 응답을 저장하지 않게 한다.
export async function GET(): Promise<Response> {
  // connection()은 try 밖에 둔다. 빌드 때 Next.js가 미리 그리기를 멈추려고 일부러 거절하는데,
  // try 안에 두면 catch가 그 거절을 오류로 찍고 500을 만든다(12-08 main 빌드 기록에서 확인).
  await connection();
  try {
    const period = getApplicationPeriodStatus(new Date());
    const remaining = applicationService.countRemainingSeats();
    return Response.json({ period, remaining }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // 실제 오류 내용은 서버 기록에만 남기고 응답에는 넣지 않는다
    console.error("[GET /api/sessions]", error);
    return errorResponse(500, "INTERNAL_ERROR");
  }
}
