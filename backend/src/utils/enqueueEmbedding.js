import { embeddingQueue } from "../queue/embeddingQueue.js";

export const enqueueEmbedding = async ({ id, name }) => {
  await embeddingQueue.add("embed-product", {
    entityType: name,
    entityId: id.toString(),
  });
};
