// helpers/conversationCache.helper.ts
import redisService from '../services/redis.service';

interface ConversationListItem {
    id: string;
    title: string;
    updatedAt: string | Date;
}

class ConversationCacheHelper {
    private readonly CACHE_TTL = 3600; // 1 hour
    private readonly KEY_PREFIX = 'user:conversations:';

    /**
     * Generate Redis key: user:conversations:userId123
     */
    private getCacheKey(userId: string): string {
        return `${this.KEY_PREFIX}${userId}`;
    }

    /**
     * Cache conversation list (only ID + title)
     * Stores as: user:conversations:userId123 → [{id, title}, {id, title}, ...]
     */
    async cacheList(userId: string, conversations: ConversationListItem[]): Promise<void> {
        try {
            const key = this.getCacheKey(userId);

            // Extract only lightweight data (no messages!)
            const lightweight = conversations.map(conv => ({
                id: conv.id,
                title: conv.title || 'New Chat',
                updatedAt: conv.updatedAt
            }));

            // Store entire array as JSON in single Redis key
            await redisService.set(key, lightweight, this.CACHE_TTL);

            console.log(`✅ Cached ${lightweight.length} conversations for user ${userId}`);
            console.log(`📦 Cache size: ~${JSON.stringify(lightweight).length} bytes`);
        } catch (error) {
            console.error('Error caching conversation list:', error);
        }
    }

    /**
     * Get cached conversation list
     * Fetches: user:conversations:userId123 → [{id, title}, {id, title}, ...]
     */
    async getList(userId: string): Promise<ConversationListItem[] | null> {
        try {
            const key = this.getCacheKey(userId);
            const cached = await redisService.get<ConversationListItem[]>(key);

            if (cached) {
                console.log(`✅ Cache HIT: ${cached.length} conversations for user ${userId}`);
            } else {
                console.log(`⚠️ Cache MISS for user ${userId}`);
            }

            return cached;
        } catch (error) {
            console.error('Error getting cached conversations:', error);
            return null;
        }
    }

    /**
     * Add new conversation to the top of cache
     * Used when creating a new conversation
     */
    async addOne(userId: string, conversation: any): Promise<void> {
        try {
            const cached = await this.getList(userId);

            const newItem = {
                id: conversation.id,
                title: conversation.title || 'New Chat',
                updatedAt: conversation.updatedAt || new Date()
            };

            if (cached) {
                // Cache exists - add new conversation to the top
                cached.unshift(newItem);
                await redisService.set(this.getCacheKey(userId), cached, this.CACHE_TTL);
                console.log(`✅ Added conversation ${conversation.id} to cache`);
            } else {
                // Cache doesn't exist - create new cache with single conversation
                await redisService.set(this.getCacheKey(userId), [newItem], this.CACHE_TTL);
                console.log(`✅ Created new cache with conversation ${conversation.id}`);
            }
        } catch (error) {
            console.error('Error adding conversation to cache:', error);
        }
    }

    /**
     * Update existing conversation in cache (e.g., when title changes)
     */
    async updateOne(userId: string, conversation: ConversationListItem): Promise<void> {
        try {
            const cached = await this.getList(userId);

            if (!cached) {
                // Cache doesn't exist - create it with this conversation
                console.log(`⚠️ Cache doesn't exist for user ${userId}, creating with conversation ${conversation.id}`);
                await redisService.set(this.getCacheKey(userId), [{
                    id: conversation.id,
                    title: conversation.title || 'New Chat',
                    updatedAt: conversation.updatedAt
                }], this.CACHE_TTL);
                console.log(`✅ Created cache with conversation ${conversation.id}`);
                return;
            }

            // Remove old version (if exists) and add updated one at the top
            const updated = cached.filter(c => c.id !== conversation.id);
            updated.unshift({
                id: conversation.id,
                title: conversation.title || 'New Chat',
                updatedAt: conversation.updatedAt
            });

            // Save entire updated array back to Redis
            await redisService.set(this.getCacheKey(userId), updated, this.CACHE_TTL);
            console.log(`✅ Updated conversation ${conversation.id} in cache`);
        } catch (error) {
            console.error('Error updating conversation in cache:', error);
        }
    }

    /**
     * Remove conversation from cache
     * Filters out the conversation and saves updated array
     */
    async removeOne(userId: string, conversationId: string): Promise<void> {
        try {
            const cached = await this.getList(userId);

            if (!cached) {
                console.log(`⚠️ Cache doesn't exist for user ${userId}, nothing to remove`);
                return;
            }

            // Filter out the deleted conversation
            const updated = cached.filter(c => c.id !== conversationId);

            // Save updated array back to Redis
            await redisService.set(this.getCacheKey(userId), updated, this.CACHE_TTL);
            console.log(`✅ Removed conversation ${conversationId} from cache`);
        } catch (error) {
            console.error('Error removing conversation from cache:', error);
        }
    }

    /**
     * Invalidate entire cache for user
     * Deletes the key: user:conversations:userId123
     */
    async invalidate(userId: string): Promise<void> {
        try {
            const key = this.getCacheKey(userId);
            await redisService.del(key);
            console.log(`✅ Invalidated cache for user ${userId}`);
        } catch (error) {
            console.error('Error invalidating cache:', error);
        }
    }

    /**
     * Check if cache exists for user
     */
    async exists(userId: string): Promise<boolean> {
        try {
            const key = this.getCacheKey(userId);
            return await redisService.exists(key);
        } catch (error) {
            console.error('Error checking cache existence:', error);
            return false;
        }
    }

    /**
     * Get cache statistics
     */
    async getStats(userId: string): Promise<{ exists: boolean; count: number; sizeBytes: number } | null> {
        try {
            const cached = await this.getList(userId);

            if (!cached) {
                return { exists: false, count: 0, sizeBytes: 0 };
            }

            return {
                exists: true,
                count: cached.length,
                sizeBytes: JSON.stringify(cached).length
            };
        } catch (error) {
            console.error('Error getting cache stats:', error);
            return null;
        }
    }
}

export default new ConversationCacheHelper();