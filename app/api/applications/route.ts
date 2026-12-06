import { errorResponse } from "@/lib/applications/errors";
import { parseApplicationInput } from "@/lib/applications/schema";
import { applicationService } from "@/lib/applications/service";

// POST /api/applications: 신청 하나를 만든다(design.md 5장)
// HTTP 요청과 응답만 맡는다. 규칙은 service.ts에 있다.
export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "INVALID_JSON");
    }

    const parsed = parseApplicationInput(body);
    if (!parsed.ok) return errorResponse(400, "VALIDATION_FAILED", parsed.fields);

    const result = applicationService.apply(parsed.data);
    if (!result.ok) return errorResponse(409, result.code);

    const { id, sessionId, createdAt } = result.application;
    return Response.json({ applicationId: id, sessionId, createdAt: createdAt.toISOString() }, { status: 201 });
  } catch (error) {
    // 실제 오류 내용은 서버 기록에만 남기고 응답에는 넣지 않는다
    console.error("[POST /api/applications]", error);
    return errorResponse(500, "INTERNAL_ERROR");
  }
}
