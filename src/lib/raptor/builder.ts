export type RaptorChunkInput = {
  id: string;
  title: string;
  content: string;
  embedding: number[];
};

export type RaptorSummaryChild = {
  id: string;
  title: string;
  content: string;
};

export type RaptorNodeDraft = {
  tempId: string;
  ownerId?: string;
  courseId?: string;
  documentId?: string;
  level: number;
  title: string;
  summary: string;
  embedding: number[];
  childChunkIds: string[];
  childNodeIds: string[];
};

export type BuildRaptorTreeInput = {
  ownerId?: string;
  courseId?: string;
  documentId?: string;
  chunks: RaptorChunkInput[];
  similarityThreshold?: number;
  maxClusterSize?: number;
  maxLevels?: number;
  summarizeCluster(input: {
    level: number;
    children: RaptorSummaryChild[];
  }): Promise<string>;
  embedTexts(texts: string[]): Promise<number[][]>;
};

export type BuildRaptorTreeResult = {
  nodes: RaptorNodeDraft[];
};

type WorkingItem = {
  id: string;
  title: string;
  content: string;
  embedding: number[];
  childChunkIds: string[];
  childNodeIds: string[];
};

export async function buildRaptorTree(
  input: BuildRaptorTreeInput,
): Promise<BuildRaptorTreeResult> {
  const maxClusterSize = input.maxClusterSize ?? 4;
  const similarityThreshold = input.similarityThreshold ?? 0.78;
  const maxLevels = input.maxLevels ?? 4;
  const nodes: RaptorNodeDraft[] = [];

  let currentItems = input.chunks.map<WorkingItem>((chunk) => ({
    id: chunk.id,
    title: chunk.title,
    content: chunk.content,
    embedding: chunk.embedding,
    childChunkIds: [chunk.id],
    childNodeIds: [],
  }));

  for (let level = 1; level <= maxLevels && currentItems.length > 0; level += 1) {
    const clusters =
      level === 1
        ? clusterItems(currentItems, similarityThreshold, maxClusterSize)
        : clusterParentItems(currentItems, similarityThreshold, maxClusterSize);

    const summaries = await Promise.all(
      clusters.map((cluster) =>
        input.summarizeCluster({
          level,
          children: cluster.map((item) => ({
            id: item.id,
            title: item.title,
            content: item.content,
          })),
        }),
      ),
    );
    const embeddings = await input.embedTexts(summaries);
    const levelNodes = clusters.map<RaptorNodeDraft>((cluster, index) => ({
      tempId: `raptor-l${level}-${String(index + 1).padStart(4, "0")}`,
      ownerId: input.ownerId,
      courseId: input.courseId,
      documentId: input.documentId,
      level,
      title: getSummaryTitle(summaries[index]),
      summary: summaries[index],
      embedding: embeddings[index],
      childChunkIds: level === 1 ? cluster.flatMap((item) => item.childChunkIds) : [],
      childNodeIds: level === 1 ? [] : cluster.map((item) => item.id),
    }));

    nodes.push(...levelNodes);

    if (levelNodes.length === 1) {
      break;
    }

    currentItems = levelNodes.map<WorkingItem>((node) => ({
      id: node.tempId,
      title: node.title,
      content: node.summary,
      embedding: node.embedding,
      childChunkIds: [],
      childNodeIds: [node.tempId],
    }));
  }

  return { nodes };
}

function clusterParentItems(
  items: WorkingItem[],
  similarityThreshold: number,
  maxClusterSize: number,
) {
  const clusters = clusterItems(items, similarityThreshold, maxClusterSize);

  return clusters.length === items.length && items.length > 1 ? [items] : clusters;
}

function clusterItems(
  items: WorkingItem[],
  similarityThreshold: number,
  maxClusterSize: number,
) {
  const remaining = [...items];
  const clusters: WorkingItem[][] = [];

  while (remaining.length > 0) {
    const seed = remaining.shift()!;
    const cluster = [seed];

    for (let index = remaining.length - 1; index >= 0; index -= 1) {
      if (cluster.length >= maxClusterSize) {
        break;
      }

      if (cosineSimilarity(seed.embedding, remaining[index].embedding) >= similarityThreshold) {
        cluster.push(remaining[index]);
        remaining.splice(index, 1);
      }
    }

    clusters.push(cluster);
  }

  return clusters;
}

function cosineSimilarity(left: number[], right: number[]) {
  const length = Math.min(left.length, right.length);
  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;

  for (let index = 0; index < length; index += 1) {
    dotProduct += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }

  if (leftMagnitude === 0 || rightMagnitude === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

function getSummaryTitle(summary: string) {
  return summary.split("\n")[0]?.replace(/^#+\s*/, "").trim() || "RAPTOR Summary";
}
