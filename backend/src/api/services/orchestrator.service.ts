import { AIService } from "./ai.service";
import { ChatService } from "./chat.service";
import { WorkflowEngine } from "../core/workflowEngine";
import { workflowQueueProducer } from "../core/workflow-queue";




export class OrchestratorService {
    private ai: AIService;
    private chat: ChatService;
    private workflowEngine: WorkflowEngine;

    constructor() {
        this.ai = new AIService(process.env.GEMINI_API_KEY || "");
        this.chat = new ChatService();
        this.workflowEngine = new WorkflowEngine();
    }

    //start of the code first message reaches here
    async handleMessage({
        userId,
        message,
        conversationId,
        sseWrite,
        sseEnd,
    }: {
        userId: string;
        message: string;
        conversationId: string;
        sseWrite: (data: any) => void;
        sseEnd: () => void;
    }) {
        {


            //save the message first 
            await this.chat.addMessage(
                conversationId,
                "user",
                message
            )

            //classify the intent of the chat 
            const intent = await this.ai.classifyIntent(message);
            console.log("\n🔍 INTENT =", intent);

            // case 1 Workflow only

            if (intent === "workflow") {
                return this.handleWorkflowOnly({
                    userId,
                    message,
                    conversationId,
                    sseWrite,
                    sseEnd,
                });
            }
            if (intent === "both") {
                return this.handleChatThenWorkflow({
                    userId,
                    message,
                    conversationId,
                    sseWrite,
                    sseEnd,
                });
            }

            // chats only or unknown 

            return this.handleChatOnly({
                message,
                conversationId,
                sseWrite,
                sseEnd,
            })

        }


    }

    private async handleWorkflowOnly({
        userId,
        message,
        conversationId,
        sseWrite,
        sseEnd,
    }: any) {
        const ack = "Sure! Running your workflow…";
        sseWrite({ token: ack });

        // Parse workflow using your existing parser
        const workflow = await this.ai.parseWorkflow(message);

        // Push to BullMQ
        await workflowQueueProducer.publish({
            userId,
            conversationId,
            workflow,
        });

        // Save the short reply in DB
        await this.chat.addMessage(conversationId, "model", ack);

        sseEnd();
    }

    private async handleChatThenWorkflow({
        userId,
        message,
        conversationId,
        sseWrite,
        sseEnd,
    }: any) {
        let fullResponse = "";

        // Stream the AI chat reply FIRST
        for await (const token of this.ai.generateStream(message)) {
            fullResponse += token;
            sseWrite({ token });
        }

        await this.chat.addMessage(conversationId, "model", fullResponse);

        // THEN parse workflow
        const workflow = await this.ai.parseWorkflow(message);

        await workflowQueueProducer.publish({
            userId,
            conversationId,
            workflow,
        });

        sseEnd();
    }



    private async handleChatOnly({
        message,
        conversationId,
        sseWrite,
        sseEnd,
    }: any) {
        let fullResponse = "";

        for await (const token of this.ai.generateStream(message)) {
            fullResponse += token;
            sseWrite({ token });
        }

        await this.chat.addMessage(conversationId, "model", fullResponse);

        sseEnd();
    }

}