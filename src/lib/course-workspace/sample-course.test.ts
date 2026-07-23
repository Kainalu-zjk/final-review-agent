import { describe, expect, it } from "vitest";

import { sampleCourse } from "./sample-course";

describe("sampleCourse", () => {
  it("represents the intermediate macroeconomics PDF courseware", () => {
    expect(sampleCourse.name).toBe("中级宏观经济学");
    expect(sampleCourse.documents).toHaveLength(13);
    expect(sampleCourse.documents[0].fileName).toBe(
      "1-IPPTChap001-Introduction-4.5-3.pdf",
    );
  });

  it("keeps preview chunks tied to a source document and page", () => {
    expect(sampleCourse.previewChunks[0]).toMatchObject({
      title: "National Income Accounting",
      sourceFile: "2-1IPPTChap002-National Income Accounting-3.pdf",
      page: 3,
    });
  });
});
