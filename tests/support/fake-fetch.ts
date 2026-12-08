import { act } from "@testing-library/react";
import { vi } from "vitest";

// 화면 테스트가 함께 쓰는 가짜 서버. fetch를 바꿔 끼워, 요청마다 응답을 테스트가 정한 때에 보낸다.

type Deferred = { resolve: (value: Response) => void; reject: (reason: unknown) => void };

export function createFakeFetch() {
  let pending: Deferred[] = [];
  // 주소와 본문은 mock.calls로 읽으므로 인자 자리만 타입으로 적는다
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
    () =>
      new Promise<Response>((resolve, reject) => {
        pending.push({ resolve, reject });
      }),
  );

  return {
    fetchMock,
    // beforeEach에서 부른다. 가짜 시계와 가짜 fetch를 켠다.
    install() {
      vi.useFakeTimers();
      pending = [];
      fetchMock.mockClear();
      vi.stubGlobal("fetch", fetchMock);
      // React Testing Library는 가짜 시계를 jest의 것만 알아본다. 모르면 setTimeout(0)을 기다리다 멈춘다.
      // jest.advanceTimersByTime 자리에 vitest의 같은 함수를 끼워 넣어 시계를 넘기게 한다.
      vi.stubGlobal("jest", { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
    },
    // n번째 요청(0부터)에 응답을 보낸다. Error를 주면 연결이 끊긴 것으로 본다.
    async respond(index: number, response: Response | Error) {
      await act(async () => {
        if (response instanceof Error) pending[index].reject(response);
        else pending[index].resolve(response);
      });
    },
    // n번째 요청의 주소와 본문
    request(index: number) {
      const [url, init] = fetchMock.mock.calls[index];
      return { url, body: JSON.parse(init?.body as string) as unknown };
    },
  };
}

export async function wait(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export function failed(status: number, code: string, message: string, fields?: Record<string, string>): Response {
  return json(status, { error: { code, message, ...(fields && { fields }) } });
}
