import { Worker } from "bullmq";
import { genEmbeddings } from "../utils/googleAi.js";
import logger from "../utils/logger.js";

// import all these models that use in this worker
import Embeddings from "../models/embeddingsModel.js";
// import the connection config of redis
import { redisConnection } from "../config/redis.js";
import Product from "../models/productModel.js";
import Collection from "../models/collectionModel.js";

const modelForEmbeddins = {
  Product: async (entityId) => {
    return await Product.findById(entityId).select(
      "name description category brand tags -_id",
    );
  },
  Collection: async(entityId) =>{
    return await Collection.findById(entityId).select(
      "name description -_id"
    )
  }
};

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
      const res =  await modelForEmbeddins[entityType](entityId);
      if (!res) return;
      const embeddings = await genEmbeddings(JSON.stringify(res));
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
