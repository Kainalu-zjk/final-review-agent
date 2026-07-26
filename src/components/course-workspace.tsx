"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FolderOpen,
  KeyRound,
  Layers3,
  MessageSquareText,
  PenLine,
  Search,
  SquareArrowOutUpRight,
  Trash2,
  Upload,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { sampleCourse } from "@/lib/course-workspace/sample-course";

type PreviewDocument =
  | {
      kind: "sample";
      id: string;
      title: string;
      fileName: string;
      fileType: string;
      sizeLabel: string;
      status: string;
    }
  | {
      kind: "upload";
      id: string;
      title: string;
      fileName: string;
      fileType: string;
      sizeLabel: string;
      status: string;
    };

type ParsedPreviewChunk = {
  id: string;
  title: string;
  sourceFile: string;
  page: number | null;
  content: string;
};

type RetrievedContextItem = {
  id: string;
  kind: "chunk" | "raptor_node";
  title: string;
  content: string;
  score: number;
  sourceFile?: string;
  pageNumber?: number | null;
  pptSlideNumber?: number | null;
  level?: number;
};

type AnswerCitation = {
  id: string;
  kind: "chunk" | "raptor_node";
  title: string;
  content?: string;
  sourceFile?: string;
  pageNumber?: number | null;
  pptSlideNumber?: number | null;
  level?: number;
};

type PracticeQuestion = {
  type: "multiple_choice" | "short_answer" | "comprehensive";
  prompt: string;
  options?: string[];
  answer: string;
  explanation: string;
  knowledgePoints: string[];
  sourceIds: string[];
};

type QuestionGrading = {
  score: number;
  matchedKnowledgePoints: string[];
  missingPoints: string[];
  improvedAnswer: string;
  feedback: string;
};

type GradingResult = {
  status: string;
  shouldSaveWrongAnswer: boolean;
  grading: QuestionGrading;
};

type WrongAnswerItem = {
  id?: string;
  question: PracticeQuestion;
  userAnswer: string;
  grading: QuestionGrading;
};

type ApiKeyProvider = "deepseek" | "jina";

type ApiKeyStatus = {
  provider: ApiKeyProvider;
  configured: boolean;
  keyLast4: string;
  updatedAt: string;
};

const questionTypeOptions: Array<{
  type: PracticeQuestion["type"];
  label: string;
  description: string;
}> = [
  {
    type: "multiple_choice",
    label: "选择题",
    description: "检查概念、定义和因果机制",
  },
  {
    type: "short_answer",
    label: "简答题",
    description: "训练模型解释和关键步骤",
  },
  {
    type: "comprehensive",
    label: "综合题",
    description: "串联章节、政策和推导",
  },
];

export function CourseWorkspace() {
  const documentCountLabel = `${sampleCourse.documents.length} 份 PDF`;
  const initialPreviewDocument = sampleCourse.documents[1] ?? sampleCourse.documents[0];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chunkRefs = useRef<Record<string, HTMLElement | null>>({});
  const uploadPreviewUrlRef = useRef("");
  const [activeDocument, setActiveDocument] = useState<PreviewDocument>({
    kind: "sample",
    id: initialPreviewDocument.id,
    title: initialPreviewDocument.title,
    fileName: initialPreviewDocument.fileName,
    fileType: initialPreviewDocument.fileType,
    sizeLabel: initialPreviewDocument.sizeLabel,
    status: initialPreviewDocument.status,
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [parsedChunks, setParsedChunks] = useState<ParsedPreviewChunk[]>([]);
  const [parseStatus, setParseStatus] = useState<string>("");
  const [saveStatus, setSaveStatus] = useState<string>("");
  const [assistantQuestion, setAssistantQuestion] = useState<string>("");
  const [retrievalStatus, setRetrievalStatus] = useState<string>("");
  const [retrievedContext, setRetrievedContext] = useState<
    RetrievedContextItem[]
  >([]);
  const [assistantAnswer, setAssistantAnswer] = useState<string>("");
  const [assistantCitations, setAssistantCitations] = useState<
    AnswerCitation[]
  >([]);
  const [answerStatus, setAnswerStatus] = useState<string>("");
  const [highlightedChunkId, setHighlightedChunkId] = useState<string>("");
  const [previewPageNumber, setPreviewPageNumber] = useState<number | null>(null);
  const [questionStatus, setQuestionStatus] = useState<string>("");
  const [practiceQuestions, setPracticeQuestions] = useState<
    PracticeQuestion[]
  >([]);
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>(
    {},
  );
  const [gradingResults, setGradingResults] = useState<
    Record<string, GradingResult>
  >({});
  const [wrongAnswers, setWrongAnswers] = useState<WrongAnswerItem[]>([]);
  const [wrongAnswerStatus, setWrongAnswerStatus] = useState<string>("");
  const [isDirectoryOpen, setIsDirectoryOpen] = useState(false);
  const [isApiSettingsOpen, setIsApiSettingsOpen] = useState(false);
  const [apiKeyStatuses, setApiKeyStatuses] = useState<ApiKeyStatus[]>([]);
  const [apiKeyForm, setApiKeyForm] = useState<Record<ApiKeyProvider, string>>({
    deepseek: "",
    jina: "",
  });
  const [apiKeyStatus, setApiKeyStatus] = useState("");
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState("");
  const [learningMode, setLearningMode] = useState<
    "assistant" | "questions" | "wrongs"
  >("assistant");

  useEffect(() => {
    return () => {
      if (uploadPreviewUrlRef.current) {
        URL.revokeObjectURL(uploadPreviewUrlRef.current);
      }
    };
  }, []);

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  function handleSelectedFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    setSelectedFiles(files);
    setParseStatus("");
    setSaveStatus("");
    setParsedChunks([]);
    setHighlightedChunkId("");
    setPreviewPageNumber(null);

    if (uploadPreviewUrlRef.current) {
      URL.revokeObjectURL(uploadPreviewUrlRef.current);
      uploadPreviewUrlRef.current = "";
    }
    setUploadPreviewUrl("");

    if (files[0]) {
      const nextUploadPreviewUrl =
        getFileExtension(files[0].name).toLowerCase() === "pdf"
          ? URL.createObjectURL(files[0])
          : "";

      uploadPreviewUrlRef.current = nextUploadPreviewUrl;
      setUploadPreviewUrl(nextUploadPreviewUrl);
      setActiveDocument({
        kind: "upload",
        id: `upload-${files[0].name}-${files[0].size}`,
        title: files[0].name,
        fileName: files[0].name,
        fileType: getFileExtension(files[0].name).toUpperCase() || "FILE",
        sizeLabel: formatBytes(files[0].size),
        status: "待解析",
      });
    }
  }

  function openLearningMode(mode: "assistant" | "questions" | "wrongs") {
    setLearningMode(mode);

    if (mode === "wrongs" && wrongAnswers.length === 0) {
      void loadWrongAnswers();
    }
  }

  async function parseSelectedFile() {
    const [file] = selectedFiles;

    if (!file) {
      return;
    }

    setParseStatus("正在解析...");

    const formData = new FormData();
    formData.set("file", file);
    formData.set("documentId", `local-${Date.now()}`);

    const response = await fetch("/api/documents/parse", {
      method: "POST",
      body: formData,
    });
    const payload = await response.json();

    if (!response.ok) {
      setParseStatus(payload.error ?? "解析失败");
      return;
    }

    setParsedChunks(payload.chunks ?? []);
    setParseStatus(`已解析 ${payload.document.chunkCount} 个 chunk`);
    setActiveDocument((current) => ({
      ...current,
      status: "已解析",
    }));
  }

  async function saveSelectedFile() {
    const [file] = selectedFiles;

    if (!file) {
      return;
    }

    setSaveStatus("正在保存...");

    const formData = new FormData();
    formData.set("courseId", sampleCourse.id);
    formData.set("file", file);

    const response = await fetch("/api/documents/ingest", {
      method: "POST",
      body: formData,
    });
    const payload = await response.json();

    if (!response.ok) {
      setSaveStatus(payload.error ?? "保存失败");
      return;
    }

    setParsedChunks(payload.chunks ?? []);
    setSaveStatus(
      `已保存 ${payload.document.id}，${payload.document.chunkCount} 个 chunk`,
    );
    setActiveDocument((current) => ({
      ...current,
      status: "已保存",
    }));
  }

  async function retrieveAssistantContext() {
    const question = assistantQuestion.trim();

    if (!question) {
      setRetrievalStatus("请输入问题后再检索");
      return;
    }

    setRetrievalStatus("正在检索课程资料...");

    const response = await fetch("/api/retrieval/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        courseId: sampleCourse.id,
        question,
      }),
    });
    const payload = await response.json();

    if (!response.ok) {
      setRetrievalStatus(payload.error ?? "检索失败");
      return;
    }

    setRetrievedContext(payload.items ?? []);
    setRetrievalStatus(`已检索 ${payload.items?.length ?? 0} 条资料证据`);
  }

  async function generateAssistantAnswer() {
    const question = assistantQuestion.trim();

    if (!question) {
      setAnswerStatus("请输入问题后再生成回答");
      return;
    }

    setAssistantAnswer("");
    setAssistantCitations([]);
    setHighlightedChunkId("");
    setAnswerStatus("正在基于资料生成回答...");

    const response = await fetch("/api/qa/stream", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        courseId: sampleCourse.id,
        question,
      }),
    });

    if (!response.ok) {
      const payload = await response.json();
      setAnswerStatus(payload.error ?? "回答生成失败");
      return;
    }

    if (!response.body) {
      setAnswerStatus("回答生成失败：没有收到流式内容");
      return;
    }

    await readAnswerStream(response.body, {
      onCitations: (citations) => {
        setAssistantCitations(citations);
        setAnswerStatus(`正在生成回答，引用 ${citations.length} 条课程证据`);
      },
      onDelta: (text) => {
        setAssistantAnswer((current) => `${current}${text}`);
      },
      onDone: () => {
        setAnswerStatus("回答生成完成");
      },
    });
  }

  async function generatePracticeQuestions(
    questionType: PracticeQuestion["type"],
  ) {
    setQuestionStatus("正在基于课程资料生成题目...");
    setPracticeQuestions([]);
    setQuestionAnswers({});
    setGradingResults({});

    const response = await fetch("/api/questions/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        courseId: sampleCourse.id,
        questionType,
        count: 3,
      }),
    });
    const payload = await response.json();

    if (!response.ok) {
      setQuestionStatus(payload.error ?? "题目生成失败");
      return;
    }

    setPracticeQuestions(payload.questions ?? []);
    setQuestionStatus(payload.status ?? "题目生成完成");
  }

  async function submitPracticeAnswer(question: PracticeQuestion, index: number) {
    const answerKey = getQuestionKey(question, index);
    const userAnswer = questionAnswers[answerKey]?.trim() ?? "";

    if (!userAnswer) {
      setQuestionStatus("请先填写答案，再提交批改。");
      return;
    }

    setQuestionStatus(`正在批改第 ${index + 1} 题...`);

    const response = await fetch("/api/questions/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        courseId: sampleCourse.id,
        question,
        userAnswer,
      }),
    });
    const payload = (await response.json()) as GradingResult | { error?: string };

    if (!response.ok) {
      setQuestionStatus(getErrorMessage(payload, "答案批改失败"));
      return;
    }

    const result = payload as GradingResult;

    setGradingResults((current) => ({
      ...current,
      [answerKey]: result,
    }));
    setQuestionStatus(result.status);

    if (result.shouldSaveWrongAnswer) {
      setWrongAnswers((current) => {
        const exists = current.some(
          (item) => item.question.prompt === question.prompt,
        );

        if (exists) {
          return current;
        }

        return [
          {
            question,
            userAnswer,
            grading: result.grading,
          },
          ...current,
        ];
      });
    }
  }

  async function loadWrongAnswers() {
    setWrongAnswerStatus("正在读取错题本...");

    const response = await fetch(
      `/api/questions/wrongs?courseId=${encodeURIComponent(sampleCourse.id)}`,
      {
        method: "GET",
      },
    );
    const payload = (await response.json()) as
      | { wrongAnswers?: WrongAnswerItem[] }
      | { error?: string };

    if (!response.ok) {
      setWrongAnswerStatus(getErrorMessage(payload, "错题本读取失败"));
      return;
    }

    const loadedWrongAnswers =
      "wrongAnswers" in payload && Array.isArray(payload.wrongAnswers)
        ? payload.wrongAnswers
        : [];

    setWrongAnswers(loadedWrongAnswers);
    setWrongAnswerStatus(
      loadedWrongAnswers.length > 0
        ? `已读取 ${loadedWrongAnswers.length} 道错题`
        : "暂无错题",
    );
  }

  async function loadApiKeyStatuses(options?: { silent?: boolean }) {
    if (!options?.silent) {
      setApiKeyStatus("正在读取 API 设置...");
    }

    const response = await fetch("/api/user-api-keys", {
      method: "GET",
    });

    if (!response.ok) {
      if (!options?.silent) {
        const payload = (await response.json()) as { error?: string };
        setApiKeyStatus(payload.error ?? "API 设置读取失败");
      }
      return;
    }

    const payload = (await response.json()) as { keys?: ApiKeyStatus[] };
    setApiKeyStatuses(payload.keys ?? []);

    if (!options?.silent) {
      setApiKeyStatus("API 设置已同步");
    }
  }

  async function saveApiKey(provider: ApiKeyProvider) {
    const apiKey = apiKeyForm[provider].trim();

    if (!apiKey) {
      setApiKeyStatus(`请先填写 ${getApiKeyProviderLabel(provider)} API Key`);
      return;
    }

    setApiKeyStatus(`正在保存 ${getApiKeyProviderLabel(provider)} API Key...`);

    const response = await fetch("/api/user-api-keys", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ provider, apiKey }),
    });
    const payload = (await response.json()) as {
      key?: ApiKeyStatus;
      error?: string;
    };

    if (!response.ok || !payload.key) {
      setApiKeyStatus(payload.error ?? "API Key 保存失败");
      return;
    }

    setApiKeyStatuses((current) => [
      payload.key as ApiKeyStatus,
      ...current.filter((item) => item.provider !== provider),
    ]);
    setApiKeyForm((current) => ({ ...current, [provider]: "" }));
    setApiKeyStatus(
      `${getApiKeyProviderLabel(provider)} 已保存，仅显示尾号 ${payload.key.keyLast4}`,
    );
  }

  async function deleteApiKey(provider: ApiKeyProvider) {
    setApiKeyStatus(`正在删除 ${getApiKeyProviderLabel(provider)} API Key...`);

    const response = await fetch("/api/user-api-keys", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ provider }),
    });
    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setApiKeyStatus(payload.error ?? "API Key 删除失败");
      return;
    }

    setApiKeyStatuses((current) =>
      current.filter((item) => item.provider !== provider),
    );
    setApiKeyStatus(`${getApiKeyProviderLabel(provider)} API Key 已删除`);
  }

  function retryWrongAnswer(item: WrongAnswerItem) {
    setPracticeQuestions([item.question]);
    setQuestionAnswers({});
    setGradingResults({});
    setQuestionStatus("已载入错题，请重新作答。");
    openLearningMode("questions");
  }

  const visibleChunks =
    parsedChunks.length > 0
      ? mergeChunks(parsedChunks, getCitationChunks(assistantCitations))
      : mergeChunks(
          getSamplePreviewChunks(activeDocument.fileName),
          getCitationChunks(assistantCitations),
        );
  const documentPreviewUrl =
    activeDocument.kind === "sample"
      ? getSampleDocumentUrl(activeDocument.fileName)
      : uploadPreviewUrl;
  const documentPreviewUrlWithLocation =
    documentPreviewUrl && previewPageNumber
      ? `${documentPreviewUrl}#page=${previewPageNumber}`
      : documentPreviewUrl;
  const canInlinePreview =
    activeDocument.fileType.toLowerCase() === "pdf" &&
    Boolean(documentPreviewUrlWithLocation);
  const canConvertedPreview = !canInlinePreview && parsedChunks.length > 0;

  function previewSampleDocument(document: (typeof sampleCourse.documents)[number]) {
    if (uploadPreviewUrlRef.current) {
      URL.revokeObjectURL(uploadPreviewUrlRef.current);
      uploadPreviewUrlRef.current = "";
      setUploadPreviewUrl("");
    }

    setActiveDocument({
      kind: "sample",
      id: document.id,
      title: document.title,
      fileName: document.fileName,
      fileType: document.fileType,
      sizeLabel: document.sizeLabel,
      status: document.status,
    });
    setSelectedFiles([]);
    setParsedChunks([]);
    setParseStatus("样例 PDF 已选中，可在右侧分段区查看已抽取预览。");
    setSaveStatus("");
    setHighlightedChunkId("");
    setPreviewPageNumber(null);
  }

  function locateCitation(citation: AnswerCitation) {
    if (citation.kind !== "chunk") {
      return;
    }

    const sampleDocument = sampleCourse.documents.find(
      (document) => document.fileName === citation.sourceFile,
    );

    if (sampleDocument) {
      if (uploadPreviewUrlRef.current) {
        URL.revokeObjectURL(uploadPreviewUrlRef.current);
        uploadPreviewUrlRef.current = "";
        setUploadPreviewUrl("");
      }

      setActiveDocument({
        kind: "sample",
        id: sampleDocument.id,
        title: sampleDocument.title,
        fileName: sampleDocument.fileName,
        fileType: sampleDocument.fileType,
        sizeLabel: sampleDocument.sizeLabel,
        status: sampleDocument.status,
      });
      setSelectedFiles([]);
      setParsedChunks([]);
      setParseStatus(
        citation.pageNumber
          ? `已定位到 ${sampleDocument.title} 第 ${citation.pageNumber} 页。`
          : `已定位到 ${sampleDocument.title}。`,
      );
      setSaveStatus("");
      setIsDirectoryOpen(false);
    }

    setPreviewPageNumber(citation.pageNumber ?? citation.pptSlideNumber ?? null);
    setHighlightedChunkId(citation.id);
    window.setTimeout(() => {
      chunkRefs.current[citation.id]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 0);
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-4 py-4 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-border pb-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="rounded-md">
                {sampleCourse.name}
              </Badge>
              <Badge variant="secondary" className="rounded-md">
                {documentCountLabel}
              </Badge>
            </div>
            <h1 className="text-2xl font-semibold leading-tight">
              期末复习工作台
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              左侧管理资料与引用原文，右侧完成问答、刷题和错题再练。当前已载入一组宏观经济学 PDF 样例，后续会替换为用户上传后的真实解析结果。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="rounded-md"
              onClick={() => {
                setIsApiSettingsOpen(true);
                void loadApiKeyStatuses();
              }}
            >
              <KeyRound />
              API 设置
            </Button>
            <Button variant="outline" className="rounded-md">
              <Search />
              搜索资料
            </Button>
            <Button className="rounded-md" onClick={openFilePicker}>
              <Upload />
              上传课程资料
            </Button>
            <input
              ref={fileInputRef}
              aria-label="选择课程资料文件"
              className="sr-only"
              type="file"
              multiple
              accept=".pdf,.pptx,.docx,.md,.markdown"
              onChange={handleSelectedFiles}
            />
          </div>
        </header>

        {isApiSettingsOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm">
            <section
              aria-label="个人 API 设置"
              className="w-full max-w-2xl rounded-lg border border-border bg-card shadow-lg"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                  <h2 className="text-base font-semibold">个人 API 设置</h2>
                  <p className="text-sm text-muted-foreground">
                    每个账号单独保存 DeepSeek 与 Jina Key，服务端加密存储。
                  </p>
                </div>
                <Button
                  className="rounded-md"
                  size="sm"
                  variant="outline"
                  onClick={() => setIsApiSettingsOpen(false)}
                >
                  关闭
                </Button>
              </div>
              <div className="space-y-4 p-5">
                {(["deepseek", "jina"] as ApiKeyProvider[]).map((provider) => {
                  const status = getApiKeyStatus(apiKeyStatuses, provider);

                  return (
                    <div
                      className="rounded-md border border-border bg-background p-4"
                      key={provider}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold">
                            {getApiKeyProviderLabel(provider)}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {provider === "deepseek"
                              ? "用于问答、RAPTOR 摘要、出题和批改"
                              : "用于 chunk 与 RAPTOR 节点向量检索"}
                          </p>
                        </div>
                        {status ? (
                          <Badge variant="secondary" className="rounded-md">
                            已配置 · ****{status.keyLast4}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="rounded-md">
                            未配置
                          </Badge>
                        )}
                      </div>
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <Input
                          aria-label={`${getApiKeyProviderLabel(provider)} API Key`}
                          autoComplete="off"
                          className="rounded-md"
                          placeholder={
                            provider === "deepseek"
                              ? "sk-..."
                              : "jina_... 或 sk-..."
                          }
                          type="password"
                          value={apiKeyForm[provider]}
                          onChange={(event) =>
                            setApiKeyForm((current) => ({
                              ...current,
                              [provider]: event.target.value,
                            }))
                          }
                        />
                        <Button
                          className="rounded-md"
                          onClick={() => void saveApiKey(provider)}
                        >
                          <KeyRound />
                          保存
                        </Button>
                        <Button
                          className="rounded-md"
                          disabled={!status}
                          variant="outline"
                          onClick={() => void deleteApiKey(provider)}
                        >
                          <Trash2 />
                          删除
                        </Button>
                      </div>
                    </div>
                  );
                })}
                {apiKeyStatus ? (
                  <p className="text-sm text-muted-foreground">{apiKeyStatus}</p>
                ) : null}
              </div>
            </section>
          </div>
        ) : null}

        <section className="grid flex-1 gap-4 py-4 lg:grid-cols-[44fr_56fr]">
          <aside className="relative flex min-h-[720px] flex-col overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <h2 className="text-base font-semibold">资料预览</h2>
                <p className="text-xs text-muted-foreground">
                  PDF 原件预览，Office/Markdown 转分段
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="rounded-md"
                  onClick={() => setIsDirectoryOpen(true)}
                >
                  <FolderOpen />
                  课程目录
                </Button>
                <Button className="rounded-md" onClick={openFilePicker}>
                  <Upload />
                  上传
                </Button>
              </div>
            </div>

            {isDirectoryOpen ? (
              <div className="absolute inset-0 z-20 bg-background/80 p-4 backdrop-blur-sm">
                <section
                  aria-label="课程资料目录"
                  className="flex h-full flex-col rounded-lg border border-border bg-card shadow-lg"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                    <div>
                      <h3 className="text-sm font-semibold">课程资料目录</h3>
                      <p className="text-xs text-muted-foreground">
                        选择一份 PDF/PPT 后在左侧预览
                      </p>
                    </div>
                    <Button
                      className="rounded-md"
                      size="sm"
                      variant="outline"
                      onClick={() => setIsDirectoryOpen(false)}
                    >
                      关闭
                    </Button>
                  </div>
                  <div
                    aria-label="课程资料列表"
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
                  >
                    <div className="space-y-2 p-4">
                      {sampleCourse.documents.map((document) => (
                        <button
                          aria-pressed={activeDocument.id === document.id}
                          className={
                            activeDocument.id === document.id
                              ? "block w-full overflow-hidden rounded-md border border-primary bg-primary/5 p-3 text-left ring-2 ring-primary/20 transition-colors"
                              : "block w-full overflow-hidden rounded-md border border-border bg-background p-3 text-left transition-colors hover:bg-muted/50"
                          }
                          key={document.id}
                          onClick={() => {
                            previewSampleDocument(document);
                            setIsDirectoryOpen(false);
                          }}
                          type="button"
                        >
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            <span className="flex min-w-0 flex-1 items-start gap-2 break-words text-sm font-medium leading-5">
                              <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                              {document.title}
                            </span>
                            <Badge variant="outline" className="shrink-0 rounded-md">
                              {document.status}
                            </Badge>
                          </div>
                          <p className="mt-1 break-all text-xs leading-5 text-muted-foreground">
                            {document.fileName}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {document.fileType} · {document.sizeLabel}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            ) : null}

            <div className="flex min-h-0 flex-1 flex-col">
              <section
                aria-label="当前预览资料"
                className="border-b border-border bg-muted/20 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileText className="size-4 text-primary" />
                      <h3 className="truncate text-sm font-semibold">
                        {activeDocument.title}
                      </h3>
                    </div>
                    <p className="mt-1 break-all text-xs leading-5 text-muted-foreground">
                      {activeDocument.fileName}
                    </p>
                  </div>
                  <Badge variant="outline" className="rounded-md">
                    {activeDocument.status}
                  </Badge>
                </div>
                <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
                  <span>类型：{activeDocument.fileType}</span>
                  <span>大小：{activeDocument.sizeLabel}</span>
                  <span>
                    来源：
                    {activeDocument.kind === "sample" ? "样例目录" : "本地上传"}
                  </span>
                </div>
                {selectedFiles.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant="secondary" className="rounded-md">
                      待上传 {selectedFiles.length} 个文件
                    </Badge>
                    <Button
                      className="rounded-md"
                      size="sm"
                      onClick={parseSelectedFile}
                    >
                      解析预览
                    </Button>
                    <Button
                      className="rounded-md"
                      size="sm"
                      variant="outline"
                      onClick={saveSelectedFile}
                    >
                      保存入库
                    </Button>
                  </div>
                ) : null}
                {parseStatus ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {parseStatus}
                  </p>
                ) : null}
                {saveStatus ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {saveStatus}
                  </p>
                ) : null}
              </section>

              <section aria-label="资料主预览" className="flex-1 bg-muted/10 p-4">
                {canInlinePreview ? (
                  <iframe
                    className="h-[430px] w-full rounded-md border border-border bg-background"
                    src={documentPreviewUrlWithLocation}
                    title={`${activeDocument.title} 预览`}
                  />
                ) : canConvertedPreview ? (
                  <div className="h-[430px] overflow-y-auto rounded-md border border-border bg-background">
                    <div className="border-b border-border bg-muted/30 px-4 py-3">
                      <p className="text-sm font-medium">转换预览</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {activeDocument.fileType} 已转换为 Markdown 分段，可滚动阅读。
                      </p>
                    </div>
                    <div className="space-y-4 p-4">
                      {visibleChunks.map((chunk) => (
                        <article
                          aria-label={`转换预览片段 ${chunk.title}`}
                          className={
                            chunk.id === highlightedChunkId
                              ? "rounded-md border border-primary bg-primary/5 p-4 ring-2 ring-primary/30"
                              : "rounded-md border border-border bg-card p-4"
                          }
                          key={`preview-${chunk.id}`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className="rounded-md">
                              {chunk.title}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {chunk.sourceFile}
                              {chunk.page ? ` · p.${chunk.page}` : ""}
                            </span>
                          </div>
                          <p className="mt-3 whitespace-pre-wrap text-sm leading-6">
                            {chunk.content}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex h-[430px] flex-col items-center justify-center rounded-md border border-dashed border-border bg-background p-6 text-center">
                    <FileText className="size-10 text-muted-foreground" />
                    <p className="mt-3 text-sm font-medium">
                      {activeDocument.fileType} 文件已选中
                    </p>
                    <p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
                      浏览器当前不能直接内嵌预览 PPTX/DOCX/Markdown 原件。点击“解析预览”后可在这里查看转换后的 Markdown 预览；PDF 可直接显示原件。
                    </p>
                  </div>
                )}
              </section>

              <section className="border-t border-border">
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <h2 className="text-sm font-semibold">引用分段</h2>
                    <p className="text-xs text-muted-foreground">
                      点击问答引用后会定位到对应片段
                    </p>
                  </div>
                  <Badge variant="secondary" className="rounded-md">
                    {visibleChunks.length} 个
                    {parsedChunks.length > 0 ? "解析" : "样例"} chunk
                  </Badge>
                </div>
                <ScrollArea className="h-[220px]">
                  <div className="space-y-3 px-4 pb-4">
                    {visibleChunks.map((chunk) => (
                      <article
                        aria-label={`资料片段 ${chunk.title}`}
                        className={
                          chunk.id === highlightedChunkId
                            ? "rounded-md border border-primary bg-primary/5 p-4 ring-2 ring-primary/30"
                            : "rounded-md border border-border bg-background p-4"
                        }
                        data-highlighted={chunk.id === highlightedChunkId}
                        key={chunk.id}
                        ref={(element) => {
                          chunkRefs.current[chunk.id] = element;
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="rounded-md">
                            {chunk.title}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {chunk.sourceFile}
                            {chunk.page ? ` · p.${chunk.page}` : ""}
                          </span>
                        </div>
                        <p className="mt-3 text-sm leading-6">
                          {chunk.content}
                        </p>
                      </article>
                    ))}
                  </div>
                </ScrollArea>
              </section>
            </div>
          </aside>

          <section className="flex min-h-[720px] flex-col rounded-lg border border-border bg-card">
            <div className="flex min-h-full flex-col">
              <div className="flex flex-col gap-3 border-b border-border px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <h2 className="text-base font-semibold">学习模式</h2>
                  <p className="text-xs text-muted-foreground">
                    问答、题库和错题本共享同一套课程证据
                  </p>
                </div>
                <div
                  aria-label="学习模式"
                  className="grid h-auto w-full grid-cols-3 rounded-lg bg-muted p-[3px] text-muted-foreground xl:w-[420px]"
                  role="tablist"
                >
                  <button
                    aria-selected={learningMode === "assistant"}
                    className={modeTabClass(learningMode === "assistant")}
                    onClick={() => openLearningMode("assistant")}
                    role="tab"
                    type="button"
                  >
                    <MessageSquareText />
                    AI问答助手
                  </button>
                  <button
                    aria-selected={learningMode === "questions"}
                    className={modeTabClass(learningMode === "questions")}
                    onClick={() => openLearningMode("questions")}
                    role="tab"
                    type="button"
                  >
                    <ClipboardCheck />
                    AI题库
                  </button>
                  <button
                    aria-selected={learningMode === "wrongs"}
                    className={modeTabClass(learningMode === "wrongs")}
                    onClick={() => openLearningMode("wrongs")}
                    role="tab"
                    type="button"
                  >
                    <PenLine />
                    错题本
                  </button>
                </div>
              </div>

              {learningMode === "assistant" ? (
                <section
                  aria-label="AI问答助手"
                  className="flex-1"
                  role="tabpanel"
                >
                <ModePanel
                  icon={<Bot className="size-5" />}
                  title="基于资料的 AI 问答"
                  description="上传资料后，我会只基于引用片段回答。"
                  footer={
                    <div className="space-y-3">
                      <Textarea
                        aria-label="向资料提问"
                        className="min-h-24 resize-none rounded-md"
                        value={assistantQuestion}
                        onChange={(event) =>
                          setAssistantQuestion(event.target.value)
                        }
                        placeholder="例如：第 3 章的动态规划状态转移怎么总结？"
                      />
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-muted-foreground">
                          无检索依据时将拒答，并提示需要补充资料。
                        </p>
                        <Button
                          className="rounded-md"
                          onClick={retrieveAssistantContext}
                          variant="outline"
                        >
                          检索资料
                        </Button>
                        <Button
                          className="rounded-md"
                          onClick={generateAssistantAnswer}
                        >
                          生成回答
                        </Button>
                      </div>
                      {answerStatus ? (
                        <p className="text-xs text-muted-foreground">
                          {answerStatus}
                        </p>
                      ) : null}
                      {assistantAnswer ? (
                        <article className="rounded-md border border-border bg-background p-4">
                          <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                            <Bot className="size-4 text-primary" />
                            AI 回答
                          </div>
                          <p className="whitespace-pre-wrap text-sm leading-6">
                            {assistantAnswer}
                          </p>
                          {assistantCitations.length > 0 ? (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {assistantCitations.map((citation) => (
                                <button
                                  aria-label={`定位引用 ${formatCitationLabel(citation)}`}
                                  className="inline-flex rounded-md"
                                  key={citation.id}
                                  onClick={() => locateCitation(citation)}
                                  type="button"
                                >
                                  <Badge
                                    className="rounded-md"
                                    variant={
                                      citation.id === highlightedChunkId
                                        ? "default"
                                        : "secondary"
                                    }
                                  >
                                    <SquareArrowOutUpRight className="size-3" />
                                    {formatCitationLabel(citation)}
                                  </Badge>
                                </button>
                              ))}
                            </div>
                          ) : null}
                        </article>
                      ) : null}
                      {retrievalStatus ? (
                        <p className="text-xs text-muted-foreground">
                          {retrievalStatus}
                        </p>
                      ) : null}
                      {retrievedContext.length > 0 ? (
                        <div className="space-y-2">
                          {retrievedContext.map((item) => (
                            <article
                              className="rounded-md border border-border bg-background p-3"
                              key={item.id}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="outline" className="rounded-md">
                                  {item.title}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {formatRetrievedContextMeta(item)}
                                </span>
                              </div>
                              <p className="mt-2 text-sm leading-6">
                                {item.content}
                              </p>
                            </article>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  }
                />
                </section>
              ) : null}

              {learningMode === "questions" ? (
                <section aria-label="AI题库" className="flex-1" role="tabpanel">
                <ModePanel
                  icon={<CheckCircle2 className="size-5" />}
                  title="AI题库"
                  description="资料解析完成后，可以按知识点生成选择题、简答题和综合题。"
                  footer={
                    <div className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-3">
                        {questionTypeOptions.map((option) => (
                          <button
                            className="rounded-md border border-border bg-background p-4 text-left transition-colors hover:bg-muted/50"
                            key={option.type}
                            onClick={() => generatePracticeQuestions(option.type)}
                            type="button"
                          >
                            <span className="text-sm font-medium">
                              生成{option.label}
                            </span>
                            <p className="mt-1 text-xs leading-5 text-muted-foreground">
                              {option.description}
                            </p>
                          </button>
                        ))}
                      </div>
                      {questionStatus ? (
                        <p className="text-xs text-muted-foreground">
                          {questionStatus}
                        </p>
                      ) : null}
                      {practiceQuestions.length > 0 ? (
                        <div className="space-y-3">
                          {practiceQuestions.map((question, index) => {
                            const questionKey = getQuestionKey(question, index);
                            const gradingResult = gradingResults[questionKey];

                            return (
                              <article
                                className="rounded-md border border-border bg-background p-4"
                                key={questionKey}
                              >
                                <div className="mb-2 flex flex-wrap items-center gap-2">
                                  <Badge variant="outline" className="rounded-md">
                                    {formatQuestionType(question.type)}
                                  </Badge>
                                  {question.knowledgePoints.map((point) => (
                                    <Badge
                                      className="rounded-md"
                                      key={point}
                                      variant="secondary"
                                    >
                                      {point}
                                    </Badge>
                                  ))}
                                </div>
                                <p className="text-sm font-medium leading-6">
                                  {question.prompt}
                                </p>
                                {question.options?.length ? (
                                  <div className="mt-3 grid gap-2">
                                    {question.options.map((option, optionIndex) => (
                                      <div
                                        className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm"
                                        key={`${optionIndex}-${option}`}
                                      >
                                        {option}
                                      </div>
                                    ))}
                                  </div>
                                ) : null}
                                <div className="mt-3 space-y-1 text-xs leading-5 text-muted-foreground">
                                  <p>参考答案：{question.answer}</p>
                                  <p>解析：{question.explanation}</p>
                                  <p>来源：{question.sourceIds.join(", ")}</p>
                                </div>
                                <div className="mt-4 space-y-2">
                                  <Textarea
                                    aria-label={`第 ${index + 1} 题答案`}
                                    className="min-h-20 resize-none rounded-md"
                                    onChange={(event) =>
                                      setQuestionAnswers((current) => ({
                                        ...current,
                                        [questionKey]: event.target.value,
                                      }))
                                    }
                                    placeholder="写下你的答案，提交后由 AI 按参考答案批改。"
                                    value={questionAnswers[questionKey] ?? ""}
                                  />
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                      className="rounded-md"
                                      onClick={() =>
                                        submitPracticeAnswer(question, index)
                                      }
                                      size="sm"
                                    >
                                      提交第 {index + 1} 题
                                    </Button>
                                  </div>
                                  {gradingResult ? (
                                    <GradingCard result={gradingResult} />
                                  ) : null}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  }
                />
                </section>
              ) : null}

              {learningMode === "wrongs" ? (
                <section aria-label="错题本" className="flex-1" role="tabpanel">
                <ModePanel
                  icon={<Layers3 className="size-5" />}
                  title="错题本"
                  description="AI 批改后的低分题会按课程和知识点沉淀，支持再练。"
                  footer={
                    <div className="space-y-3">
                      {wrongAnswerStatus ? (
                        <p className="text-xs text-muted-foreground">
                          {wrongAnswerStatus}
                        </p>
                      ) : null}
                      {wrongAnswers.length > 0 ? (
                        wrongAnswers.map((item) => (
                          <article
                            className="rounded-md border border-border bg-background p-4"
                            key={item.question.prompt}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge className="rounded-md" variant="destructive">
                                {item.grading.score} 分
                              </Badge>
                              {item.question.knowledgePoints.map((point) => (
                                <Badge
                                  className="rounded-md"
                                  key={point}
                                  variant="secondary"
                                >
                                  {point}
                                </Badge>
                              ))}
                            </div>
                            <p className="mt-3 text-sm font-medium leading-6">
                              {item.question.prompt}
                            </p>
                            <p className="mt-2 text-xs leading-5 text-muted-foreground">
                              缺失点：{item.grading.missingPoints.join("、") || "无"}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-muted-foreground">
                              改进答案：{item.grading.improvedAnswer}
                            </p>
                            <Button
                              className="mt-3 rounded-md"
                              onClick={() => retryWrongAnswer(item)}
                              size="sm"
                              variant="outline"
                            >
                              再练
                            </Button>
                          </article>
                        ))
                      ) : (
                        <div className="rounded-md border border-border bg-background p-4">
                          <p className="text-sm font-medium">暂无错题</p>
                          <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            完成练习和批改后，这里会显示薄弱知识点、缺失点和改进答案。
                          </p>
                        </div>
                      )}
                    </div>
                  }
                />
                </section>
              ) : null}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}

function modeTabClass(isActive: boolean) {
  return [
    "relative inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    isActive
      ? "bg-background text-foreground shadow-sm"
      : "text-foreground/60 hover:text-foreground",
  ].join(" ");
}

function getQuestionKey(question: PracticeQuestion, index: number) {
  return `${question.type}-${index}-${question.prompt}`;
}

function getErrorMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }

  return fallback;
}

function GradingCard({ result }: { result: GradingResult }) {
  return (
    <article className="rounded-md border border-border bg-muted/30 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="rounded-md" variant="outline">
          {result.grading.score} 分
        </Badge>
        {result.grading.matchedKnowledgePoints.map((point) => (
          <Badge className="rounded-md" key={point} variant="secondary">
            命中：{point}
          </Badge>
        ))}
      </div>
      <div className="mt-2 space-y-1 text-xs leading-5 text-muted-foreground">
        <p>{result.status}</p>
        <p>缺失点：{result.grading.missingPoints.join("、") || "无"}</p>
        <p>改进答案：{result.grading.improvedAnswer}</p>
        <p>反馈：{result.grading.feedback}</p>
      </div>
    </article>
  );
}

type StreamEvent =
  | {
      type: "citations";
      citations: AnswerCitation[];
    }
  | {
      type: "delta";
      text: string;
    }
  | {
      type: "done";
    };

async function readAnswerStream(
  stream: ReadableStream<Uint8Array>,
  handlers: {
    onCitations(citations: AnswerCitation[]): void;
    onDelta(text: string): void;
    onDone(): void;
  },
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    buffer = readBufferedEvents(buffer, handlers);
  }

  buffer += decoder.decode();
  readBufferedEvents(`${buffer}\n`, handlers);
}

function readBufferedEvents(
  buffer: string,
  handlers: {
    onCitations(citations: AnswerCitation[]): void;
    onDelta(text: string): void;
    onDone(): void;
  },
) {
  const lines = buffer.split("\n");
  const pending = lines.pop() ?? "";

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      continue;
    }

    const event = JSON.parse(trimmed) as StreamEvent;

    if (event.type === "citations") {
      handlers.onCitations(event.citations);
    } else if (event.type === "delta") {
      handlers.onDelta(event.text);
    } else {
      handlers.onDone();
    }
  }

  return pending;
}

function formatCitationLabel(citation: AnswerCitation) {
  if (citation.kind === "raptor_node") {
    return `${citation.title} · RAPTOR L${citation.level ?? "?"}`;
  }

  const location = citation.pageNumber
    ? `p.${citation.pageNumber}`
    : citation.pptSlideNumber
      ? `slide ${citation.pptSlideNumber}`
      : "source";

  return `${citation.title} · ${citation.sourceFile ?? "chunk"} · ${location}`;
}

function getSampleDocumentUrl(fileName: string) {
  return `/sample-documents/${encodeURIComponent(fileName)}`;
}

function formatQuestionType(type: PracticeQuestion["type"]) {
  if (type === "multiple_choice") {
    return "选择题";
  }

  if (type === "short_answer") {
    return "简答题";
  }

  return "综合题";
}

function getApiKeyProviderLabel(provider: ApiKeyProvider) {
  return provider === "deepseek" ? "DeepSeek" : "Jina";
}

function getApiKeyStatus(
  statuses: ApiKeyStatus[],
  provider: ApiKeyProvider,
) {
  return statuses.find((status) => status.provider === provider);
}

function getCitationChunks(citations: AnswerCitation[]): ParsedPreviewChunk[] {
  return citations.flatMap((citation) => {
    if (citation.kind !== "chunk" || !citation.content) {
      return [];
    }

    return [
      {
        id: citation.id,
        title: citation.title,
        sourceFile: citation.sourceFile ?? "chunk",
        page: citation.pageNumber ?? null,
        content: citation.content,
      },
    ];
  });
}

function mergeChunks(
  primaryChunks: readonly ParsedPreviewChunk[],
  citationChunks: ParsedPreviewChunk[],
) {
  const seen = new Set<string>();
  const chunks: ParsedPreviewChunk[] = [];

  for (const chunk of [...primaryChunks, ...citationChunks]) {
    if (seen.has(chunk.id)) {
      continue;
    }

    seen.add(chunk.id);
    chunks.push(chunk);
  }

  return chunks;
}

function getSamplePreviewChunks(fileName: string) {
  const chunks = sampleCourse.previewChunks.filter(
    (chunk) => chunk.sourceFile === fileName,
  );

  return chunks.length > 0 ? chunks : sampleCourse.previewChunks;
}

function getFileExtension(fileName: string) {
  return fileName.split(".").at(-1) ?? "";
}

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatRetrievedContextMeta(item: RetrievedContextItem) {
  if (item.kind === "raptor_node") {
    return `RAPTOR L${item.level ?? "?"} · ${formatScore(item.score)}`;
  }

  const location = item.pageNumber
    ? `p.${item.pageNumber}`
    : item.pptSlideNumber
      ? `slide ${item.pptSlideNumber}`
      : "source";

  return `${item.sourceFile ?? "chunk"} · ${location} · ${formatScore(item.score)}`;
}

function formatScore(score: number) {
  return `${Math.round(score * 100)}%`;
}

function ModePanel({
  icon,
  title,
  description,
  footer,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  footer: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-xl">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
              {icon}
            </div>
            <div>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="text-sm leading-6 text-muted-foreground">
                {description}
              </p>
            </div>
          </div>
          <Separator className="my-5" />
          {footer}
        </div>
      </div>
    </div>
  );
}
