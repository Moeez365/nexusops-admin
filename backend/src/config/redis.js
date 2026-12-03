import IORedis from "ioredis";
import config from "./env.js"

export const redisConnection = new IORedis(config.REDIS_URL || "redis://127.0.0.1:6379", {
  maxRetriesPerRequest: null,
});