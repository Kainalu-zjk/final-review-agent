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
        "National income accounting builds the measurement language of macroeconomics. GDP measures final goods and services produced within a country, and the expenditure identity writes output as Y = C + I + G + NX. The chapter distinguishes GDP, GNP, national income, disposable income, real versus nominal values, and price indexes, so later models can explain output, inflation and living standards with consistent definitions.",
    },
    {
      id: "chunk-as-ad-001",
      title: "Aggregate Supply and Demand",
      sourceFile: "4-IPPTChap005-Aggregate Supply and Demand-5.5.pdf",
      page: 6,
      heading: "Short-run output and price adjustment",
      content:
        "The aggregate demand and aggregate supply framework connects spending decisions with output and prices. In the short run, demand shocks can move output away from potential output because prices and wages adjust slowly. In the longer run, adjustment in wages, expectations and prices pushes the economy back toward potential output, changing the price level rather than permanently changing real output.",
    },
    {
      id: "chunk-policy-001",
      title: "Monetary and Fiscal Policy",
      sourceFile: "9-IPPTChap012-monetary and Fiscal Policy.pdf",
      page: 11,
      heading: "Policy mix and stabilization",
      content:
        "Fiscal policy changes government spending and taxes, shifting planned expenditure and aggregate demand. Monetary policy changes money supply or interest rates, influencing investment, consumption and exchange rates. Stabilization policy compares the size and timing of multipliers, crowding out, interest-rate responses and inflation pressure, so a policy mix can support output without creating excessive price instability.",
    },
    {
      id: "chunk-growth-001",
      title: "Growth, Accumulation and Policy",
      sourceFile: "3-IPPTChap003-004-growth, accumulation and policy-new-4.pdf",
      page: 8,
      heading: "Capital accumulation, productivity and steady-state growth",
      content:
        "Growth analysis explains why living standards rise over time. Capital accumulation increases output per worker but faces diminishing returns; saving and investment affect the level of output, while sustained long-run growth depends on productivity, technology and human capital. Policy discussions focus on saving incentives, education, institutions, innovation and the trade-off between current consumption and future productive capacity.",
    },
    {
      id: "chunk-phillips-001",
      title: "Inflation, Unemployment and the Phillips Curve",
      sourceFile: "6-IPPTChap007-008-Inflation and Unemployment -2-3.pdf",
      page: 10,
      heading: "Expectations, unemployment and inflation dynamics",
      content:
        "The Phillips curve links inflation dynamics to unemployment, output gaps and expectations. In the short run, expansionary demand can reduce unemployment but may raise inflation. In the long run, expected inflation adjusts, so unemployment tends back toward the natural rate. This makes expectations, credibility and supply shocks central to understanding disinflation and stabilization policy.",
    },
    {
      id: "chunk-is-lm-001",
      title: "Money, Interest and Income",
      sourceFile: "8-IPPTChap011-16-money, interest,and income.pdf",
      page: 9,
      heading: "Goods-market and money-market equilibrium",
      content:
        "The IS-LM framework studies short-run equilibrium in goods and money markets. The IS curve summarizes combinations of output and interest rates where planned spending equals output; the LM curve summarizes money-market equilibrium. Fiscal expansion tends to shift IS right, raising output and interest rates, while monetary expansion shifts LM right, lowering interest rates and raising output in the short run.",
    },
  ] satisfies PreviewChunk[],
} as const;
