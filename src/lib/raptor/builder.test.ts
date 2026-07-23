import { describe, expect, it, vi } from "vitest";

import { buildRaptorTree } from "./builder";

describe("buildRaptorTree", () => {
  it("clusters similar chunks and builds a higher summary level", async () => {
    const summarizeCluster = vi.fn(async ({ children }) =>
      children.map((child) => child.title).join(" + "),
    );
    const embedTexts = vi.fn(async (texts: string[]) =>
      texts.map((text) =>
        text.includes("Fiscal") || text.includes("Monetary") ? [1, 0] : [0, 1],
      ),
    );

    const tree = await buildRaptorTree({
      chunks: [
        {
          id: "chunk-fiscal",
          title: "Fiscal Policy",
          content: "Government spending shifts aggregate demand.",
          embedding: [1, 0],
        },
        {
          id: "chunk-monetary",
          title: "Monetary Policy",
          content: "Interest rates affect investment and output.",
          embedding: [0.98, 0.02],
        },
        {
          id: "chunk-open-economy",
          title: "Open Economy",
          content: "Exchange rates connect domestic output to trade.",
          embedding: [0, 1],
        },
      ],
      similarityThreshold: 0.9,
      maxClusterSize: 2,
      summarizeCluster,
      embedTexts,
    });

    expect(tree.nodes).toHaveLength(3);
    expect(tree.nodes[0]).toMatchObject({
      level: 1,
      title: "Fiscal Policy + Monetary Policy",
      childChunkIds: ["chunk-fiscal", "chunk-monetary"],
      childNodeIds: [],
    });
    expect(tree.nodes[1]).toMatchObject({
      level: 1,
      title: "Open Economy",
      childChunkIds: ["chunk-open-economy"],
      childNodeIds: [],
    });
    expect(tree.nodes[2]).toMatchObject({
      level: 2,
      childChunkIds: [],
      childNodeIds: [tree.nodes[0].tempId, tree.nodes[1].tempId],
    });
    expect(summarizeCluster).toHaveBeenCalledTimes(3);
    expect(embedTexts).toHaveBeenCalledWith([
      "Fiscal Policy + Monetary Policy",
      "Open Economy",
    ]);
  });

  it("keeps user and course context on generated nodes", async () => {
    const tree = await buildRaptorTree({
      ownerId: "user-a",
      courseId: "course-a",
      documentId: "document-a",
      chunks: [
        {
          id: "chunk-1",
          title: "GDP",
          content: "GDP measures final goods and services.",
          embedding: [1, 0],
        },
      ],
      summarizeCluster: async ({ children }) => children[0].title,
      embedTexts: async () => [[1, 0]],
    });

    expect(tree.nodes[0]).toMatchObject({
      ownerId: "user-a",
      courseId: "course-a",
      documentId: "document-a",
      level: 1,
    });
  });
});
