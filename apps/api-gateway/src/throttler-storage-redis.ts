import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { ThrottlerStorage } from "@nestjs/throttler";
import Redis from "ioredis";

interface ThrottlerStorageRecord {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

@Injectable()
export class ThrottlerStorageRedis
  implements ThrottlerStorage, OnModuleDestroy
{
  private redis: Redis;

  constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST || "127.0.0.1",
      port: parseInt(process.env.REDIS_PORT || "6379"),
    });
  }

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
  ): Promise<ThrottlerStorageRecord> {
    // seperate key for counting requests
    const counterKey = `throttle:counter:${key}`;
    const metaKey = `throttle:meta:${key}`;

    const totalHits = await this.redis.incr(counterKey);

    if (totalHits === 1) {
      // setting expiration for only conter key
      await this.redis.pexpire(counterKey, ttl);
    }

    const pttl = await this.redis.pttl(counterKey);
    const timeToExpire = pttl > 0 ? pttl : ttl;
    const isBlocked = totalHits > limit;
    const timeToBlockExpire = isBlocked ? blockDuration : 0;

    // storing meta in redis
    const meta = { totalHits, timeToExpire, isBlocked, timeToBlockExpire };
    await this.redis.set(metaKey, JSON.stringify(meta), "PX", ttl);

    return meta;
  }

  async getRecord(key: string): Promise<ThrottlerStorageRecord | null> {
    const metaKey = `throttle:meta:${key}`;
    const data = await this.redis.get(metaKey);
    if (!data) return null;
    return JSON.parse(data);
  }

  async resetRecord(key: string): Promise<void> {
    const counterKey = `throttle:counter:${key}`;
    const metaKey = `throttle:meta:${key}`;
    await this.redis.del(counterKey, metaKey);
  }

  async onModuleDestroy() {
    await this.redis.quit();
  }
}
