import { describe, expect, it, vi } from "vitest";

import { createPostHandler } from "./handler";

describe("POST /api/qa/stream", () => {
  it("requires an authenticated user", async () => {
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue(null),
      streamQuestion: vi.fn(),
    });

    const response = await handler(requestWithJson({}));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("streams citations before answer deltas", async () => {
    const streamQuestion = vi.fn().mockResolvedValue({
      citations: [
        {
          id: "chunk-1",
          kind: "chunk",
          title: "Fiscal Policy",
          sourceFile: "macro.pdf",
          pageNumber: 12,
          pptSlideNumber: null,
        },
      ],
      answerStream: streamFromStrings(["Fiscal ", "policy."]),
    });
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      streamQuestion,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        question: "What is fiscal policy?",
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain(
      "application/x-ndjson",
    );
    expect(await response.text()).toBe(
      '{"type":"citations","citations":[{"id":"chunk-1","kind":"chunk","title":"Fiscal Policy","sourceFile":"macro.pdf","pageNumber":12,"pptSlideNumber":null}]}\n{"type":"delta","text":"Fiscal "}\n{"type":"delta","text":"policy."}\n{"type":"done"}\n',
    );
    expect(streamQuestion).toHaveBeenCalledWith({
      ownerId: "user-a",
      courseId: "course-a",
      question: "What is fiscal policy?",
    });
  });

  it("validates the required question", async () => {
    const streamQuestion = vi.fn();
    const handler = createPostHandler({
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-a" } }),
      streamQuestion,
    });

    const response = await handler(
      requestWithJson({
        courseId: "course-a",
        question: " ",
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Question is required",
    });
    expect(streamQuestion).not.toHaveBeenCalled();
  });
});

function requestWithJson(value: unknown) {
  return {
    json: async () => value,
  } as Request;
}

function streamFromStrings(values: string[]) {
  return new ReadableStream<string>({
    start(controller) {
      for (const value of values) {
        controller.enqueue(value);
      }

      controller.close();
    },
  });
}
