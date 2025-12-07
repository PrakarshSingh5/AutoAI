// services/redis.service.ts
import Redis from 'ioredis';

class RedisService {
    private client: Redis;

    constructor() {
        const redisUrl = process.env.UPSTASH_REDIS_URL || process.env.REDIS_URL;
        
        if (redisUrl) {
            this.client = new Redis(redisUrl, {
                tls: { rejectUnauthorized: false },
                family: 0,
                maxRetriesPerRequest: 3
            });
        } else {
            this.client = new Redis({
                host: process.env.REDIS_HOST || 'localhost',
                port: parseInt(process.env.REDIS_PORT || '6379'),
                password: process.env.REDIS_PASSWORD,
                tls: process.env.REDIS_TLS === 'true' ? {} : undefined
            });
        }

        this.client.on('error', (err) => {
            console.error('❌ Redis Error:', err.message);
        });

        this.client.on('connect', () => {
            console.log('✅ Redis Connected');
        });
    }

    async set(key: string, value: any, expirySeconds?: number): Promise<void> {
        try {
            const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
            if (expirySeconds) {
                await this.client.setex(key, expirySeconds, stringValue);
            } else {
                await this.client.set(key, stringValue);
            }
        } catch (error) {
            console.error('Redis SET error:', error);
            throw error;
        }
    }

    /**
     * Get value by key
     */
    async get<T = any>(key: string): Promise<T | null> {
        try {
            const value = await this.client.get(key);
            if (!value) return null;
            
            try {
                return JSON.parse(value);
            } catch {
                return value as T;
            }
        } catch (error) {
            console.error('Redis GET error:', error);
            return null;
        }
    }

    /**
     * Delete a key
     */
    async del(key: string): Promise<void> {
        try {
            await this.client.del(key);
        } catch (error) {
            console.error('Redis DEL error:', error);
        }
    }

    /**
     * Check if key exists
     */
    async exists(key: string): Promise<boolean> {
        try {
            const result = await this.client.exists(key);
            return result === 1;
        } catch (error) {
            console.error('Redis EXISTS error:', error);
            return false;
        }
    }

    /**
     * Set expiry on existing key
     */
    async expire(key: string, seconds: number): Promise<void> {
        try {
            await this.client.expire(key, seconds);
        } catch (error) {
            console.error('Redis EXPIRE error:', error);
        }
    }

    /**
     * Get multiple keys by pattern
     */
    async keys(pattern: string): Promise<string[]> {
        try {
            return await this.client.keys(pattern);
        } catch (error) {
            console.error('Redis KEYS error:', error);
            return [];
        }
    }

    /**
     * Delete multiple keys by pattern
     */
    async delPattern(pattern: string): Promise<void> {
        try {
            const keys = await this.keys(pattern);
            if (keys.length > 0) {
                await this.client.del(...keys);
            }
        } catch (error) {
            console.error('Redis DEL pattern error:', error);
        }
    }

    /**
     * Increment a counter
     */
    async incr(key: string): Promise<number> {
        try {
            return await this.client.incr(key);
        } catch (error) {
            console.error('Redis INCR error:', error);
            throw error;
        }
    }

    /**
     * Set if not exists (atomic)
     */
    async setnx(key: string, value: any, expirySeconds?: number): Promise<boolean> {
        try {
            const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
            if (expirySeconds) {
                const result = await this.client.set(key, stringValue, 'EX', expirySeconds, 'NX');
                return result === 'OK';
            } else {
                const result = await this.client.setnx(key, stringValue);
                return result === 1;
            }
        } catch (error) {
            console.error('Redis SETNX error:', error);
            return false;
        }
    }

    /**
     * Get client for advanced operations
     */
    getClient(): Redis {
        return this.client;
    }
}

export default new RedisService();