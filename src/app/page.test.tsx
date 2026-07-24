import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Home from "./page";

const fetchMock = vi.fn();

afterEach(() => {
  fetchMock.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Home", () => {
  it("renders the course review workspace shell", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "期末复习工作台",
      }),
    ).toBeInTheDocument();

    expect(screen.getByText("中级宏观经济学")).toBeInTheDocument();
    expect(screen.getByText("13 份 PDF")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "上传课程资料" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "资料预览" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "资料主预览" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("National Income Accounting").length).toBeGreaterThan(
      0,
    );
  });

  it("exposes the three learning modes with empty states", () => {
    render(<Home />);

    const assistantTab = screen.getByRole("tab", { name: "AI问答助手" });
    const questionBankTab = screen.getByRole("tab", { name: "AI题库" });
    const wrongAnswersTab = screen.getByRole("tab", { name: "错题本" });

    expect(assistantTab).toHaveAttribute("aria-selected", "true");
    expect(questionBankTab).toBeInTheDocument();
    expect(wrongAnswersTab).toBeInTheDocument();

    const assistantPanel = screen.getByRole("tabpanel", {
      name: "AI问答助手",
    });

    expect(
      within(assistantPanel).getByText("上传资料后，我会只基于引用片段回答。"),
    ).toBeInTheDocument();
  });

  it("shows files selected from the upload entry", () => {
    render(<Home />);

    const file = new File(["macro notes"], "macro-review.md", {
      type: "text/markdown",
    });

    fireEvent.change(screen.getByLabelText("选择课程资料文件"), {
      target: { files: [file] },
    });

    expect(screen.getByText("待上传 1 个文件")).toBeInTheDocument();
    expect(screen.getAllByText("macro-review.md").length).toBeGreaterThan(0);
    const previewPanel = screen.getByRole("region", {
      name: "当前预览资料",
    });
    expect(previewPanel).toHaveTextContent("macro-review.md");
    expect(previewPanel).toHaveTextContent("来源：本地上传");
  });

  it("switches the persistent preview when a sample PDF is clicked", () => {
    render(<Home />);

    fireEvent.click(screen.getByRole("button", { name: "课程目录" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: /Aggregate Supply and Demand/,
      }),
    );

    const previewPanel = screen.getByRole("region", {
      name: "当前预览资料",
    });

    expect(
      within(previewPanel).getByText("4-IPPTChap005-Aggregate Supply and Demand-5.5.pdf"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "课程资料目录" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/wages adjust slowly/),
    ).toBeInTheDocument();
  });

  it("requests a markdown parse preview for the selected file", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        document: {
          fileName: "macro-review.md",
          chunkCount: 1,
        },
        chunks: [
          {
            id: "doc-1-chunk-0001",
            title: "GDP",
            sourceFile: "macro-review.md",
            page: null,
            content: "# GDP\nGDP measures final goods and services.",
          },
        ],
      }),
    });
    render(<Home />);

    fireEvent.change(screen.getByLabelText("选择课程资料文件"), {
      target: {
        files: [
          new File(["# GDP\nGDP measures final goods and services."], "macro-review.md", {
            type: "text/markdown",
          }),
        ],
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "解析预览" }));

    expect(await screen.findByText("已解析 1 个 chunk")).toBeInTheDocument();
    expect(screen.getByText("转换预览")).toBeInTheDocument();
    expect(
      screen.getByLabelText("转换预览片段 GDP"),
    ).toHaveTextContent("GDP measures final goods and services.");
    expect(screen.getAllByText("GDP").length).toBeGreaterThan(0);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/documents/parse",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("saves the selected markdown file into the course", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        document: {
          id: "doc-1",
          fileName: "macro-review.md",
          chunkCount: 1,
        },
        chunks: [
          {
            id: "doc-1-chunk-0001",
            title: "GDP",
            sourceFile: "macro-review.md",
            page: null,
            content: "# GDP\nGDP measures final goods and services.",
          },
        ],
      }),
    });
    render(<Home />);

    fireEvent.change(screen.getByLabelText("选择课程资料文件"), {
      target: {
        files: [
          new File(
            ["# GDP\nGDP measures final goods and services."],
            "macro-review.md",
            {
              type: "text/markdown",
            },
          ),
        ],
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存入库" }));

    expect(await screen.findByText("已保存 doc-1，1 个 chunk")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/documents/ingest",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("retrieves course context from the assistant panel", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            id: "node-1",
            kind: "raptor_node",
            title: "Policy Mix",
            content: "Fiscal and monetary policies affect aggregate demand.",
            score: 0.95,
            level: 2,
          },
          {
            id: "chunk-1",
            kind: "chunk",
            title: "Fiscal Policy",
            content: "Government spending shifts aggregate demand.",
            score: 0.92,
            sourceFile: "macro.pdf",
            pageNumber: 12,
            pptSlideNumber: null,
          },
        ],
      }),
    });
    render(<Home />);

    fireEvent.change(screen.getByLabelText("向资料提问"), {
      target: {
        value: "How does fiscal policy affect aggregate demand?",
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "检索资料" }));

    expect(await screen.findByText("Policy Mix")).toBeInTheDocument();
    expect(screen.getByText("Fiscal Policy")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/retrieval/search",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("streams a grounded assistant answer with citations", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      body: streamFromStrings([
        '{"type":"citations","citations":[{"id":"chunk-policy-001","kind":"chunk","title":"Monetary and Fiscal Policy","sourceFile":"9-IPPTChap012-monetary and Fiscal Policy.pdf","pageNumber":11,"pptSlideNumber":null}]}\n',
        '{"type":"delta","text":"Government spending "}\n',
        '{"type":"delta","text":"raises aggregate demand. [chunk-policy-001]"}\n',
        '{"type":"done"}\n',
      ]),
    });
    render(<Home />);

    fireEvent.change(screen.getByLabelText("向资料提问"), {
      target: {
        value: "How does fiscal policy affect aggregate demand?",
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "生成回答" }));

    expect(
      await screen.findByText(
        "Government spending raises aggregate demand. [chunk-policy-001]",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "定位引用 Monetary and Fiscal Policy · 9-IPPTChap012-monetary and Fiscal Policy.pdf · p.11",
      }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "定位引用 Monetary and Fiscal Policy · 9-IPPTChap012-monetary and Fiscal Policy.pdf · p.11",
      }),
    );
    expect(screen.getByLabelText("当前预览资料")).toHaveTextContent(
      "9-IPPTChap012-monetary and Fiscal Policy.pdf",
    );
    expect(screen.getByTitle("Monetary and Fiscal Policy 预览")).toHaveAttribute(
      "src",
      "/sample-documents/9-IPPTChap012-monetary%20and%20Fiscal%20Policy.pdf#page=11",
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/qa/stream",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("highlights the source chunk when a citation is clicked", async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      body: streamFromStrings([
        '{"type":"citations","citations":[{"id":"db-chunk-policy-042","kind":"chunk","title":"IS-LM Policy Mix","content":"The retrieved original chunk explains how fiscal expansion shifts IS while monetary expansion shifts LM.","sourceFile":"uploaded-policy.pdf","pageNumber":42,"pptSlideNumber":null}]}\n',
        '{"type":"delta","text":"Policy mix is cited. [db-chunk-policy-042]"}\n',
        '{"type":"done"}\n',
      ]),
    });
    render(<Home />);

    fireEvent.change(screen.getByLabelText("向资料提问"), {
      target: {
        value: "Where is the policy mix source?",
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "生成回答" }));

    expect(
      await screen.findByLabelText("资料片段 IS-LM Policy Mix"),
    ).toHaveTextContent(
      "The retrieved original chunk explains how fiscal expansion shifts IS while monetary expansion shifts LM.",
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: "定位引用 IS-LM Policy Mix · uploaded-policy.pdf · p.42",
      }),
    );

    await waitFor(() => {
      expect(screen.getByLabelText("资料片段 IS-LM Policy Mix")).toHaveAttribute(
        "data-highlighted",
        "true",
      );
    });
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    });
  });

  it("generates practice questions from the question bank tab", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "已基于课程资料生成 1 道题。",
        questions: [
          {
            type: "multiple_choice",
            prompt: "Which policy shifts aggregate demand?",
            options: [
              "Government spending",
              "Weather",
              "Population age",
              "Calendar dates",
            ],
            answer: "Government spending",
            explanation:
              "The source chunk states that government spending shifts aggregate demand.",
            knowledgePoints: ["Fiscal policy", "Aggregate demand"],
            sourceIds: ["chunk-1"],
          },
        ],
      }),
    });
    render(<Home />);

    const questionBankTab = screen.getByRole("tab", { name: "AI题库" });
    fireEvent.pointerDown(questionBankTab, { button: 0, ctrlKey: false });
    fireEvent.mouseDown(questionBankTab, { button: 0, ctrlKey: false });
    fireEvent.click(questionBankTab);
    const generateButtons = await screen.findAllByRole("button", {
      name: /^(生成|鐢熸垚)/,
    });
    fireEvent.click(generateButtons[0]);

    expect(
      await screen.findByText("Which policy shifts aggregate demand?"),
    ).toBeInTheDocument();
    expect(screen.getByText("Government spending")).toBeInTheDocument();
    expect(screen.getByText("Fiscal policy")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/questions/generate",
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("grades a practice answer and saves a low score into the wrong-answer tab", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: "已基于课程资料生成 1 道题。",
          questions: [
            {
              type: "short_answer",
              prompt: "Explain how government spending affects aggregate demand.",
              answer: "Government spending shifts aggregate demand.",
              explanation:
                "The source chunk states that fiscal policy changes planned expenditure.",
              knowledgePoints: ["Fiscal policy", "Aggregate demand"],
              sourceIds: ["chunk-1"],
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: "AI 批改完成，已加入错题本。",
          shouldSaveWrongAnswer: true,
          grading: {
            score: 45,
            matchedKnowledgePoints: ["Aggregate demand"],
            missingPoints: ["Fiscal multiplier"],
            improvedAnswer:
              "Government spending shifts aggregate demand and can be amplified by the fiscal multiplier.",
            feedback: "The answer identifies the policy but misses the mechanism.",
          },
        }),
      });
    render(<Home />);

    fireEvent.click(screen.getByRole("tab", { name: "AI题库" }));
    const generateButtons = await screen.findAllByRole("button", {
      name: /^(生成|鐢熸垚)/,
    });
    fireEvent.click(generateButtons[1]);
    await screen.findByText(
      "Explain how government spending affects aggregate demand.",
    );

    fireEvent.change(screen.getByLabelText("第 1 题答案"), {
      target: { value: "Government spending." },
    });
    fireEvent.click(screen.getByRole("button", { name: "提交第 1 题" }));

    expect(await screen.findByText("45 分")).toBeInTheDocument();
    expect(screen.getByText(/Fiscal multiplier/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/questions/submit",
      expect.objectContaining({
        method: "POST",
      }),
    );

    fireEvent.click(screen.getByRole("tab", { name: "错题本" }));
    expect(
      screen.getByText("Explain how government spending affects aggregate demand."),
    ).toBeInTheDocument();
    expect(screen.getByText("再练")).toBeInTheDocument();
  });

  it("loads persisted wrong answers when opening the wrong-answer tab", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        wrongAnswers: [
          {
            id: "wrong-1",
            userAnswer: "Government spending.",
            question: {
              type: "short_answer",
              prompt: "Explain fiscal policy.",
              answer: "Fiscal policy shifts aggregate demand.",
              explanation: "Based on retrieved course material.",
              knowledgePoints: ["Fiscal policy"],
              sourceIds: ["chunk-1"],
            },
            grading: {
              score: 45,
              matchedKnowledgePoints: ["Aggregate demand"],
              missingPoints: ["Fiscal multiplier"],
              improvedAnswer:
                "Government spending shifts aggregate demand through the multiplier.",
              feedback: "Missing the mechanism.",
            },
          },
        ],
      }),
    });
    render(<Home />);

    fireEvent.click(screen.getByRole("tab", { name: "错题本" }));

    expect(await screen.findByText("Explain fiscal policy.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/questions/wrongs?courseId="),
      expect.objectContaining({
        method: "GET",
      }),
    );
  });

  it("reopens a wrong answer as a fresh practice question", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        wrongAnswers: [
          {
            id: "wrong-1",
            userAnswer: "Government spending.",
            question: {
              type: "short_answer",
              prompt: "Explain fiscal policy.",
              answer: "Fiscal policy shifts aggregate demand.",
              explanation: "Based on retrieved course material.",
              knowledgePoints: ["Fiscal policy"],
              sourceIds: ["chunk-1"],
            },
            grading: {
              score: 45,
              matchedKnowledgePoints: ["Aggregate demand"],
              missingPoints: ["Fiscal multiplier"],
              improvedAnswer:
                "Government spending shifts aggregate demand through the multiplier.",
              feedback: "Missing the mechanism.",
            },
          },
        ],
      }),
    });
    render(<Home />);

    fireEvent.click(screen.getByRole("tab", { name: "错题本" }));
    fireEvent.click(await screen.findByRole("button", { name: "再练" }));

    expect(screen.getByRole("tab", { name: "AI题库" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Explain fiscal policy.")).toBeInTheDocument();
    expect(screen.getByLabelText("第 1 题答案")).toHaveValue("");
    expect(screen.getByRole("button", { name: "提交第 1 题" })).toBeInTheDocument();
  });
});

function streamFromStrings(values: string[]) {
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const value of values) {
        controller.enqueue(encoder.encode(value));
      }

      controller.close();
    },
  });
}
