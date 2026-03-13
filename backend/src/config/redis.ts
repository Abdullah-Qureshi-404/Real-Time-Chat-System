import { createClient, type RedisClientType } from "redis";

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const memoryStore = new Map<string, string>();

let client: RedisClientType | null = null;
let redisReady = false;

const createPatternRegex = (pattern: string) => {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped.replace(/\*/g, ".*")}$`);
};

const getMemoryKeys = (pattern: string) => {
  if (pattern === "*") {
    return [...memoryStore.keys()];
  }

  const regex = createPatternRegex(pattern);
  return [...memoryStore.keys()].filter((key) => regex.test(key));
};

try {
  client = createClient({
    url: redisUrl,
    socket: {
      // Avoid noisy infinite reconnect loops in local dev when Redis isn't running.
      reconnectStrategy: false,
    },
  });

  client.on("ready", () => {
    redisReady = true;
    console.log("Redis Connected");
  });

  client.on("error", (err) => {
    redisReady = false;
    console.warn("Redis unavailable. Falling back to in-memory store.", err);
  });

  client.connect().catch((err) => {
    redisReady = false;
    console.warn("Redis connection failed. Using in-memory store.", err);
  });
} catch (err) {
  redisReady = false;
  console.warn("Redis initialization failed. Using in-memory store.", err);
}

const redis = {
  async set(key: string, value: string) {
    if (client && redisReady) {
      try {
        await client.set(key, value);
        return;
      } catch {
        redisReady = false;
      }
    }
    memoryStore.set(key, value);
  },

  async get(key: string) {
    if (client && redisReady) {
      try {
        return await client.get(key);
      } catch {
        redisReady = false;
      }
    }
    return memoryStore.get(key) || null;
  },

  async del(key: string) {
    if (client && redisReady) {
      try {
        await client.del(key);
      } catch {
        redisReady = false;
      }
    }
    memoryStore.delete(key);
  },

  async keys(pattern: string) {
    if (client && redisReady) {
      try {
        return await client.keys(pattern);
      } catch {
        redisReady = false;
      }
    }
    return getMemoryKeys(pattern);
  },
};

export default redis;
