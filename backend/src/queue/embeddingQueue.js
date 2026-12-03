import { Queue } from "bullmq";
import { redisConnection } from "../config/redis.js";

export const embeddingQueue = new Queue("embedding-generation", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3, // Retry up to 3 times if the AI API fails
    backoff: {
      type: "exponential",
      delay: 2000, // Wait 2s, then 4s, then 8s
    },
    removeOnComplete: 100, // Keep only the last 100 completed jobs
    removeOnFail: 500,     // Keep failed jobs for debugging
  },
});