export type SampleDocument = {
  id: string;
  title: string;
  fileName: string;
  fileType: "PDF";
  sizeLabel: string;
  status: "待解析" | "样例";
};

export type PreviewChunk = {
  id: string;
  title: string;
  sourceFile: string;
  page: number;
  heading: string;
  content: string;
};

export const sampleCourse = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "中级宏观经济学",
  sourceFolder: "C:\\Users\\Administrator\\Desktop\\2026-中级宏观经济学-全英-pdf",
  documents: [
    {
      id: "macro-ch01",
      title: "Introduction",
      fileName: "1-IPPTChap001-Introduction-4.5-3.pdf",
      fileType: "PDF",
      sizeLabel: "596 KB",
      status: "样例",
    },
    {
      id: "macro-ch02",
      title: "National Income Accounting",
      fileName: "2-1IPPTChap002-National Income Accounting-3.pdf",
      fileType: "PDF",
      sizeLabel: "1.2 MB",
      status: "样例",
    },
    {
      id: "macro-ch03-04",
      title: "Growth, Accumulation and Policy",
      fileName: "3-IPPTChap003-004-growth, accumulation and policy-new-4.pdf",
      fileType: "PDF",
      sizeLabel: "2.1 MB",
      status: "样例",
    },
    {
      id: "macro-ch05",
      title: "Aggregate Supply and Demand",
      fileName: "4-IPPTChap005-Aggregate Supply and Demand-5.5.pdf",
      fileType: "PDF",
      sizeLabel: "745 KB",
      status: "样例",
    },
    {
      id: "macro-ch06",
      title: "Aggregate Supply and the Phillips Curve",
      fileName: "5-IPPTChap006-Aggregate Supply and the Phillips Curve-6.5-3.pdf",
      fileType: "PDF",
      sizeLabel: "982 KB",
      status: "样例",
    },
    {
      id: "macro-ch07-08",
      title: "Inflation and Unemployment",
      fileName: "6-IPPTChap007-008-Inflation and Unemployment -2-3.pdf",
      fileType: "PDF",
      sizeLabel: "1.2 MB",
      status: "样例",
    },
    {
      id: "macro-ch10",
      title: "Income and Spending",
      fileName: "7-IPPTChap010---income and spending .pdf",
      fileType: "PDF",
      sizeLabel: "2.0 MB",
      status: "样例",
    },
    {
      id: "macro-ch11-16",
      title: "Money, Interest, and Income",
      fileName: "8-IPPTChap011-16-money, interest,and income.pdf",
      fileType: "PDF",
      sizeLabel: "2.2 MB",
      status: "样例",
    },
    {
      id: "macro-ch12",
      title: "Monetary and Fiscal Policy",
      fileName: "9-IPPTChap012-monetary and Fiscal Policy.pdf",
      fileType: "PDF",
      sizeLabel: "1.3 MB",
      status: "样例",
    },
    {
      id: "macro-ch13",
      title: "International Linkages",
      fileName: "10-IPPTChap013-International Linkages.pdf",
      fileType: "PDF",
      sizeLabel: "2.0 MB",
      status: "样例",
    },
    {
      id: "macro-ch09-17-18",
      title: "Fiscal and Monetary Policies",
      fileName: "11-IPPTChap009-17-18Fiscal and Monetary Policies.pdf",
      fileType: "PDF",
      sizeLabel: "1.9 MB",
      status: "样例",
    },
    {
      id: "macro-ch14",
      title: "Consumption and Saving",
      fileName: "12-IPPTChap014-Consumption and Saving.pdf",
      fileType: "PDF",
      sizeLabel: "1.1 MB",
      status: "样例",
    },
    {
      id: "macro-ch15",
      title: "Investment Spending",
      fileName: "13-IPPTChap015-Investment Spending.pdf",
      fileType: "PDF",
      sizeLabel: "1.3 MB",
      status: "样例",
    },
  ] satisfies SampleDocument[],
  previewChunks: [
    {
      id: "chunk-national-income-001",
      title: "National Income Accounting",
      sourceFile: "2-1IPPTChap002-National Income Accounting-3.pdf",
      page: 3,
      heading: "GDP, GNP and national income identities",
      content:
        "This preview represents the Markdown chunk that will be produced from the macroeconomics slides. It keeps the source file, page number and heading so later answers can cite the original courseware.",
    },
    {
      id: "chunk-as-ad-001",
      title: "Aggregate Supply and Demand",
      sourceFile: "4-IPPTChap005-Aggregate Supply and Demand-5.5.pdf",
      page: 6,
      heading: "Short-run output and price adjustment",
      content:
        "The left reading pane will show cleaned Markdown paragraphs. RAPTOR leaf nodes will point back to these chunks, while summary nodes will explain broader links across chapters.",
    },
    {
      id: "chunk-policy-001",
      title: "Monetary and Fiscal Policy",
      sourceFile: "9-IPPTChap012-monetary and Fiscal Policy.pdf",
      page: 11,
      heading: "Policy mix and stabilization",
      content:
        "Question generation and grading will reuse the same source metadata. When a student misses a policy mechanism, the wrong-answer entry can connect back to this chunk and its knowledge point.",
    },
  ] satisfies PreviewChunk[],
} as const;
