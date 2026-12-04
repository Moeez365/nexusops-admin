import { Worker } from "bullmq";
import { genEmbeddings } from "../utils/googleAi.js";
import logger from "../utils/logger.js";

// import all these models that use in this worker
import Embeddings from "../models/embeddingsModel.js";
// import the connection config of redis
import { redisConnection } from "../config/redis.js";
import Product from "../models/productModel.js";

export const embeddingWorker = () => {
  const worker = new Worker(
    "embedding-generation",
    async (job) => {
      if (!job.data) return;
      const { entityId, entityType } = job.data;
      if (!entityId || !entityType) {
        throw new UnrecoverableError(
          "Job data must include entityId, entityType, and entity",
        );
      }
      const product = await Product.findById(entityId).select(
        "name description category brand tags -_id",
      );
      if (!product) return;
      const embeddings = await genEmbeddings(JSON.stringify(product));
      if (!Array.isArray(embeddings) || embeddings.length === 0) {
        throw new Error(
          `Empty embedding returned for ${entityType}:${entityId}`,
        );
      }

      await Embeddings.findOneAndUpdate(
        { entityType, entityId },
        { $set: { entityId, entityType, embeddings } },
        { upsert: true, new: true, runValidators: true },
      );
    },
    {
      connection: redisConnection.duplicate(),
      concurrency: 5,
    },
  );

  worker.on("failed", (job, error) => {
    logger.error(`[EmbeddingWorker] Job ${job?.id} failed: ${error.message}`);
  });
  worker.on("error", (error) => {
    logger.error(`[EmbeddingWorker] Worker error: ${error.message}`);
  });
};
