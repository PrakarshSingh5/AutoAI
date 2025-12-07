import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export class ChatService {
    async createConversation(userId: string, title: string = "New Chat") {
        return await prisma.conversation.create({
            data: {
                userId,
                title,
            },
            include: {
                messages: true,
            },
        });
    }

    async getConversations(userId: string) {
        return await prisma.conversation.findMany({
            where: { userId },
            orderBy: { updatedAt: "desc" },
            include: {
                messages: {
                    take: 1,
                    orderBy: { createdAt: "desc" },
                },
            },
        });
    }

    async getConversation(conversationId: string, userId: string) {
        return await prisma.conversation.findFirst({
            where: { id: conversationId, userId },
            include: {
                messages: {
                    orderBy: { createdAt: "asc" },
                },
            },
        });
    }

    async addMessage(conversationId: string, role: string, content: string) {
        return await prisma.message.create({
            data: {
                conversationId,
                role,
                content,
            },
        });
    }

    async updateConversationTitle(conversationId: string, title: string) {
        return await prisma.conversation.update({
            where: { id: conversationId },
            data: { title },
        });
    }

    async deleteConversation(conversationId: string, userId: string) {
        // First, delete all messages in the conversation
        await prisma.message.deleteMany({
            where: { conversationId }
        });

        // Then delete the conversation
        return await prisma.conversation.delete({
            where: {
                id: conversationId,
                userId: userId // Ensure user owns the conversation
            },
        });
    }
}
