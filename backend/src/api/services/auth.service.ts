import prisma from "../../database/prismaClient";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export interface RegisterInput {
  email: string;
  password: string;
  name?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

class AuthService {
  async register(input: RegisterInput) {
    const { email, password, name } = input;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new Error("User already exists");

    const hashed = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashed,
        name,
      },
    });

    return { id: user.id, email: user.email };
  }

  async login(input: LoginInput) {
    const { email, password } = input;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error("Invalid email or password");

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new Error("Invalid email or password");

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || "supersecret",
      { expiresIn: "7d" }
    );

    return { token, user: { id: user.id, email: user.email } };
  }

  verifyToken(token: string) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET || "supersecret");
    } catch {
      return null;
    }
  }

  /**
   * Delete user account and ALL related data
   * This includes:
   * - All conversations and their messages
   * - All user services (connected accounts)
   * - Redis cache (conversation lists)
   * - The user account itself
   */
  async deleteAccount(userId: string) {
    console.log(`🗑️ Starting account deletion for user: ${userId}`);

    try {
      // 1. Delete all messages in user's conversations
      // First, get all conversation IDs for this user
      const userConversations = await prisma.conversation.findMany({
        where: { userId },
        select: { id: true }
      });

      const conversationIds = userConversations.map(c => c.id);

      if (conversationIds.length > 0) {
        // Delete all messages in these conversations
        const deletedMessages = await prisma.message.deleteMany({
          where: { conversationId: { in: conversationIds } }
        });
        console.log(`✅ Deleted ${deletedMessages.count} messages`);

        // Delete all conversations
        const deletedConversations = await prisma.conversation.deleteMany({
          where: { userId }
        });
        console.log(`✅ Deleted ${deletedConversations.count} conversations`);
      }

      // 2. Delete all user services (connected accounts like Gmail, etc.)
      const deletedServices = await prisma.userService.deleteMany({
        where: { userId }
      });
      console.log(`✅ Deleted ${deletedServices.count} connected services`);

      // 3. Clear Redis cache for this user
      try {
        const conversationCache = (await import('../helpers/conversationCache.helper')).default;

        // Clear conversation list cache
        await conversationCache.invalidate(userId);
        console.log(`✅ Cleared Redis cache for user`);
      } catch (redisError) {
        console.warn(`⚠️ Failed to clear Redis cache:`, redisError);
        // Continue with deletion even if Redis fails
      }

      // 4. Finally, delete the user account
      const deletedUser = await prisma.user.delete({
        where: { id: userId }
      });

      console.log(`✅ Successfully deleted account for: ${deletedUser.email}`);
      return deletedUser;

    } catch (error) {
      console.error(`❌ Error during account deletion:`, error);
      throw new Error(`Failed to delete account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export default new AuthService();
