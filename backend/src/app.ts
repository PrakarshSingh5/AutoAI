import express, { Application } from "express";
import cors from "cors";
import dotenv from "dotenv";
import routes from "./api/routes";
import { errorMiddleware } from "./api/middlewares/error.middleware";
import cookieParser from "cookie-parser";

dotenv.config();

export const createApp = (): Application => {
  const app = express();

  app.use(
    cors({
      origin: "http://localhost:5173", // Frontend URL - required for credentials
      credentials: true, // Allow cookies
    })
  );

  app.use(cookieParser());

  app.use(express.json());

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "automation-backend" });
  });

  // API routes
  app.use("/api", routes);

  // Global error handler
  app.use(errorMiddleware);

  return app;
};
