import { Queue } from "bullmq";

export const workflowQueue = new Queue("workflow-execute", {
  connection: { host: "127.0.0.1", port: 6379 },
});

export const workflowQueueProducer = {
  publish: async (data: any) => {
    await workflowQueue.add("execute", data);
  },
};
