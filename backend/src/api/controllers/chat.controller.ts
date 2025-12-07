import { Request, Response } from "express";
import { ChatService } from "../services/chat.service";
import AIService from "../services/ai.service";
import conversationCache from "../helpers/conversationCache.helper";
import { OrchestratorService } from "../services/orchestrator.service";

const chatService = new ChatService();
const aiService = new AIService(process.env.GEMINI_API_KEY || "");
const orchestratorService = new OrchestratorService();

export const createConversation = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { title } = req.body;

        const conversation = await chatService.createConversation(userId, title);

        // ✅ Add single conversation to cache (creates or updates cache)
        await conversationCache.addOne(userId, conversation);

        res.status(201).json(conversation);
    } catch (error: any) {
        console.error("Create Conversation Error:", error);
        res.status(500).json({ error: error.message });
    }
};

export const getConversations = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;

        // Try cache first (FAST - only ID + title, ~2KB for 100 conversations)
        const cached = await conversationCache.getList(userId);
        if (cached) {
            console.log(`⚡ Cache HIT: Returned ${cached.length} conversations in ~5-20ms`);
            return res.json(cached);
        }

        // Cache miss - fetch from DB
        console.log(`⚠️ Cache MISS: Fetching from DB...`);
        const conversations = await chatService.getConversations(userId);

        // Extract only ID + title (no messages!)
        const lightweight = conversations.map(conv => ({
            id: conv.id,
            title: conv.title || 'New Chat',
            updatedAt: conv.updatedAt
        }));

        // ✅ Cache the array of conversations
        await conversationCache.cacheList(userId, lightweight);
        console.log(`✅ Cached ${lightweight.length} conversations for future requests`);

        return res.json(lightweight);
    } catch (error: any) {
        console.error("Get Conversations Error:", error);
        return res.status(500).json({ error: error.message });
    }
};

export const getStreamData = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user?.id;
        const { message, conversationId } = req.query;

        if (!userId || !message || !conversationId) {
            return res.status(400).json({ error: "Bad request" });
        }

        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders();

        const sseWrite = (data: any) => {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        };
        const sseEnd = () => {
            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
            res.end();
        };

        await orchestratorService.handleMessage({
            userId,
            message: String(message),
            conversationId: String(conversationId),
            sseWrite,
            sseEnd,
        });
    } catch (err) {
        console.error("Orchestrator error:", err);
        res.write(`data: ${JSON.stringify({ error: "Internal error" })}\n\n`);
        res.end();
    }
};

export const getConversation = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { conversationId } = req.params;

        // Always fetch from DB when user clicks on a conversation
        // This gets the full conversation with all messages
        console.log(`📥 Fetching full conversation ${conversationId} from DB...`);
        const conversation = await chatService.getConversation(conversationId, userId);

        if (!conversation) {
            res.status(404).json({ error: "Conversation not found" });
            return;
        }

        console.log(`✅ Loaded conversation with ${conversation.messages?.length || 0} messages`);
        res.json(conversation);
    } catch (error: any) {
        console.error("Get Conversation Error:", error);
        res.status(500).json({ error: error.message });
    }
};

// export const sendMessage = async (req: Request, res: Response) => {
//     try {
//         const userId = (req as any).user.id;
//         const { conversationId, message } = req.body;

//         // Verify conversation ownership
//         const conversation = await chatService.getConversation(conversationId, userId);
//         if (!conversation) {
//             res.status(404).json({ error: "Conversation not found" });
//             return;
//         }

//         // Save user message
//         await chatService.addMessage(conversationId, "user", message);

//         // Get chat history for AI context
//         const history = conversation.messages.map((msg: any) => ({
//             role: msg.role,
//             content: msg.content
//         }));
//         history.push({ role: "user", content: message });

//         // Generate AI response
//         const aiResponse = await aiService.chat(message, history);

//         // Save AI response
//         const savedResponse = await chatService.addMessage(conversationId, "model", aiResponse);

//         // Auto-generate title on first message
//         const isFirstMessage = conversation.messages.filter((msg: any) => msg.role === "user").length === 0;
//         if (isFirstMessage) {
//             try {
//                 const generatedTitle = await aiService.generateConversationTitle(message);
//                 await chatService.updateConversationTitle(conversationId, generatedTitle);

//                 // ✅ Update cache with new title
//                 await conversationCache.updateOne(userId, {
//                     id: conversationId,
//                     title: generatedTitle,
//                     updatedAt: new Date()
//                 });

//                 console.log(`✅ Generated title: "${generatedTitle}"`);
//             } catch (titleError) {
//                 console.error("Failed to generate title:", titleError);
//             }
//         }

//         res.json(savedResponse);
//     } catch (error: any) {
//         console.error("Chat Error:", error);
//         res.status(500).json({ error: error.message });
//     }
// };

export const deleteConversation = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { conversationId } = req.params;

        // Try to get conversation, but handle connection errors gracefully
        let conversation;
        try {
            conversation = await chatService.getConversation(conversationId, userId);
        } catch (dbError: any) {
            console.error("Database connection error:", dbError.message);
            // If it's a connection error, still try to remove from cache
            if (dbError.message?.includes("Can't reach database")) {
                await conversationCache.removeOne(userId, conversationId);
                return res.status(503).json({
                    error: "Database temporarily unavailable. Please try again in a moment."
                });
            }
            throw dbError;
        }

        if (!conversation) {
            res.status(404).json({ error: "Conversation not found" });
            return;
        }

        await chatService.deleteConversation(conversationId, userId);

        // ✅ Remove from cache
        await conversationCache.removeOne(userId, conversationId);

        console.log(`✅ Deleted conversation ${conversationId}`);
        res.json({ success: true, message: "Conversation deleted successfully" });
    } catch (error: any) {
        console.error("Delete Conversation Error:", error);

        // Provide user-friendly error message for connection issues
        if (error.message?.includes("Can't reach database")) {
            res.status(503).json({
                error: "Database temporarily unavailable. Please try again in a moment."
            });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
};