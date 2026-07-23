import { XMLParser } from "fast-xml-parser";

export type ConvertedDocument = {
  markdown: string;
  fileType: "markdown" | "pdf" | "docx" | "pptx";
  contentType: string;
};

type PDFParseInstance = {
  getText: () => Promise<{
    pages?: Array<{
      num: number;
      text: string;
    }>;
    text?: string;
  }>;
  destroy?: () => Promise<void>;
};

type PDFParseClass = new (options: { data: Uint8Array }) => PDFParseInstance;

type ConvertDependencies = {
  PDFParse?: PDFParseClass;
  officeArchive?: OfficeArchiveModule;
};

type OfficeFile = {
  name?: string;
  async: (type: "string") => Promise<string>;
};

type OfficeArchive = {
  file: {
    (path: string): OfficeFile | null;
    (path: RegExp): OfficeFile[];
  };
};

type OfficeArchiveModule = {
  loadAsync: (data: Uint8Array) => Promise<OfficeArchive>;
};

const markdownExtensions = new Set(["md", "markdown"]);

export async function convertUploadedDocument(
  file: File,
  dependencies: ConvertDependencies = {},
): Promise<ConvertedDocument> {
  const extension = getExtension(file.name);

  if (markdownExtensions.has(extension)) {
    return {
      markdown: await file.text(),
      fileType: "markdown",
      contentType: file.type || "text/markdown",
    };
  }

  if (extension === "pdf") {
    return {
      markdown: await convertPdfToMarkdown(file, dependencies),
      fileType: "pdf",
      contentType: file.type || "application/pdf",
    };
  }

  if (extension === "docx") {
    return {
      markdown: await convertDocxToMarkdown(file, dependencies),
      fileType: "docx",
      contentType:
        file.type ||
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
  }

  if (extension === "pptx") {
    return {
      markdown: await convertPptxToMarkdown(file, dependencies),
      fileType: "pptx",
      contentType:
        file.type ||
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    };
  }

  throw new Error("Unsupported file type");
}

export function isSupportedDocumentFile(fileName: string) {
  const extension = getExtension(fileName);

  return (
    markdownExtensions.has(extension) ||
    extension === "pdf" ||
    extension === "docx" ||
    extension === "pptx"
  );
}

function getExtension(fileName: string) {
  return fileName.split(".").at(-1)?.toLowerCase() ?? "";
}

async function convertPdfToMarkdown(
  file: File,
  dependencies: ConvertDependencies,
) {
  const PDFParse = dependencies.PDFParse ?? (await loadPDFParse());
  const parser = new PDFParse({
    data: new Uint8Array(await file.arrayBuffer()),
  });

  try {
    const result = await parser.getText();
    const pages = result.pages ?? [];

    if (pages.length === 0) {
      return `# ${file.name}\n\n${result.text ?? ""}`.trim();
    }

    return [
      `# ${file.name}`,
      ...pages.map((page) => `## Page ${page.num}\n${page.text.trim()}`),
    ]
      .join("\n\n")
      .trim();
  } finally {
    await parser.destroy?.();
  }
}

async function loadPDFParse(): Promise<PDFParseClass> {
  const pdfParseModule = await import("pdf-parse");

  return pdfParseModule.PDFParse;
}

async function convertDocxToMarkdown(
  file: File,
  dependencies: ConvertDependencies,
) {
  const archive = await loadOfficeArchive(file, dependencies);
  const documentXml = await archive.file("word/document.xml")?.async("string");

  return [`# ${file.name}`, ...extractTextBlocks(documentXml ?? "")]
    .join("\n\n")
    .trim();
}

async function convertPptxToMarkdown(
  file: File,
  dependencies: ConvertDependencies,
) {
  const archive = await loadOfficeArchive(file, dependencies);
  const slides = archive
    .file(/^ppt\/slides\/slide\d+\.xml$/)
    .sort((left, right) => getSlideNumber(left) - getSlideNumber(right));

  const slideMarkdown = await Promise.all(
    slides.map(async (slide) => {
      const slideNumber = getSlideNumber(slide);
      const textBlocks = extractTextBlocks(await slide.async("string"));

      return `## Slide ${slideNumber}\n${textBlocks.join("\n\n")}`;
    }),
  );

  return [`# ${file.name}`, ...slideMarkdown].join("\n\n").trim();
}

async function loadOfficeArchive(
  file: File,
  dependencies: ConvertDependencies,
) {
  const officeArchive = dependencies.officeArchive ?? (await loadJSZip());

  return officeArchive.loadAsync(new Uint8Array(await file.arrayBuffer()));
}

async function loadJSZip(): Promise<OfficeArchiveModule> {
  const jszipModule = await import("jszip");

  return jszipModule.default;
}

function extractTextBlocks(xml: string) {
  const parser = createXMLParser();
  const parsedXml = parser.parse(xml);
  const textValues = collectTextValues(parsedXml);

  return textValues.map(normalizeTextBlock).filter(Boolean);
}

function createXMLParser() {
  return new XMLParser({
    ignoreAttributes: false,
  });
}

function collectTextValues(value: unknown): string[] {
  if (typeof value === "string") {
    return [];
  }

  if (Array.isArray(value)) {
    return value.flatMap(collectTextValues);
  }

  if (!value || typeof value !== "object") {
    return [];
  }

  return Object.entries(value).flatMap(([key, entry]) => {
    if ((key === "w:t" || key === "a:t") && typeof entry === "string") {
      return [entry];
    }

    return collectTextValues(entry);
  });
}

function normalizeTextBlock(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function getSlideNumber(file: OfficeFile) {
  const match = file.name?.match(/slide(\d+)\.xml$/);

  return match ? Number(match[1]) : 0;
}
