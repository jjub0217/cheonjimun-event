import { cancelErrorResponse } from "@/lib/applications/errors";
import { parseCancelInput } from "@/lib/applications/schema";
import { applicationService } from "@/lib/applications/service";

// POST /api/applications/cancel: 신청 하나를 취소한다(design.md 5장, D35)
// 신청 번호와 이메일을 주소가 아니라 본문에 담는다. 주소에 넣으면 서버 접속 기록에 남는다(D35).
// HTTP 요청과 응답만 맡는다. 규칙은 service.ts에 있다.
export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return cancelErrorResponse(400, "INVALID_JSON");
    }

    const parsed = parseCancelInput(body);
    if (!parsed.ok) return cancelErrorResponse(400, "VALIDATION_FAILED", parsed.fields);

    const result = applicationService.cancel(parsed.data);
    if (!result.ok) {
      const status = result.code === "APPLICATION_NOT_FOUND" ? 404 : 409;
      return cancelErrorResponse(status, result.code);
    }

    const { id, sessionId, cancelledAt } = result.application;
    return Response.json({ applicationId: id, sessionId, cancelledAt: cancelledAt.toISOString() }, { status: 200 });
  } catch (error) {
    // 실제 오류 내용은 서버 기록에만 남기고 응답에는 넣지 않는다
    console.error("[POST /api/applications/cancel]", error);
    return cancelErrorResponse(500, "INTERNAL_ERROR");
  }
}
