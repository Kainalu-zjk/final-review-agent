export type MarkdownChunk = {
  id: string;
  documentId: string;
  sourceFile: string;
  title: string;
  content: string;
  startLine: number;
  endLine: number;
  page: number | null;
  pptSlide: number | null;
};

export type ChunkMarkdownInput = {
  documentId: string;
  sourceFile: string;
  markdown: string;
  maxCharacters?: number;
};

type Section = {
  title: string;
  startLine: number;
  lines: string[];
};

export function cleanMarkdown(markdown: string): string {
  const lines = markdown
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim().replace(/[ \t]+/g, " "));

  const cleanedLines: string[] = [];

  for (const line of lines) {
    const previous = cleanedLines.at(-1);

    if (line === "" && (previous === "" || previous === undefined)) {
      continue;
    }

    cleanedLines.push(line);
  }

  return cleanedLines.join("\n").trim();
}

export function chunkMarkdown(input: ChunkMarkdownInput): MarkdownChunk[] {
  const maxCharacters = input.maxCharacters ?? 1_200;
  const cleaned = cleanMarkdown(input.markdown);

  if (!cleaned) {
    return [];
  }

  return splitIntoSections(cleaned)
    .flatMap((section) => splitSection(section, maxCharacters))
    .map((section, index) => {
      const content = section.lines.join("\n").trim();

      return {
        id: `${input.documentId}-chunk-${String(index + 1).padStart(4, "0")}`,
        documentId: input.documentId,
        sourceFile: input.sourceFile,
        title: section.title,
        content,
        startLine: section.startLine,
        endLine: section.startLine + section.lines.length - 1,
        page: getPageNumber(section.title),
        pptSlide: getPptSlideNumber(section.title),
      };
    });
}

function getPageNumber(title: string) {
  const match = title.match(/^page\s+(\d+)$/i);

  return match ? Number(match[1]) : null;
}

function getPptSlideNumber(title: string) {
  const match = title.match(/^slide\s+(\d+)$/i);

  return match ? Number(match[1]) : null;
}

function splitIntoSections(markdown: string): Section[] {
  const lines = markdown.split("\n");
  const sections: Section[] = [];
  let current: Section | null = null;

  lines.forEach((line, index) => {
    const heading = line.match(/^(#{1,6})\s+(.+)$/);

    if (heading) {
      if (current) {
        sections.push(current);
      }

      current = {
        title: heading[2].trim(),
        startLine: index + 1,
        lines: [line],
      };
      return;
    }

    if (!current) {
      current = {
        title: "Untitled",
        startLine: index + 1,
        lines: [],
      };
    }

    current.lines.push(line);
  });

  if (current) {
    sections.push(current);
  }

  return sections.filter((section) => section.lines.join("").trim().length > 0);
}

function splitSection(section: Section, maxCharacters: number): Section[] {
  if (section.lines.join("\n").length <= maxCharacters) {
    return [section];
  }

  const chunks: Section[] = [];
  let currentLines: string[] = [];
  let currentStartLine = section.startLine;

  section.lines.forEach((line, offset) => {
    const nextLines = [...currentLines, line];

    if (
      currentLines.length > 0 &&
      nextLines.join("\n").length > maxCharacters
    ) {
      chunks.push({
        title: section.title,
        startLine: currentStartLine,
        lines: currentLines,
      });
      currentLines = [line];
      currentStartLine = section.startLine + offset;
      return;
    }

    currentLines = nextLines;
  });

  if (currentLines.length > 0) {
    chunks.push({
      title: section.title,
      startLine: currentStartLine,
      lines: currentLines,
    });
  }

  return chunks;
}
