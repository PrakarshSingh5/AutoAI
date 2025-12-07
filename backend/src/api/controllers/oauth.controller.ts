import { Request, Response } from "express";
import axios from "axios";
import serviceManager from "../services/servicesManager.service";

const GOOGLE_REDIRECT_URI =
  "http://localhost:5001/api/oauth/google-sheets/callback";

export const googleSheetsAuth = (_req: Request, res: Response) => {
  const url =
    "https://accounts.google.com/o/oauth2/v2/auth?" +
    new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      redirect_uri: GOOGLE_REDIRECT_URI,
      response_type: "code",
      scope:
        "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.readonly",
      access_type: "offline",
      prompt: "consent",
    });

  res.redirect(url.toString());
};

export const googleSheetsCallback = async (req: Request, res: Response) => {
  const code = req.query.code as string;

  const response = await axios.post("https://oauth2.googleapis.com/token", {
    code,
    client_id: process.env.GOOGLE_CLIENT_ID,
    client_secret: process.env.GOOGLE_CLIENT_SECRET,
    redirect_uri: GOOGLE_REDIRECT_URI,
    grant_type: "authorization_code",
  });

  const tokens = response.data;

  await serviceManager.connectService("default_user", "google_sheets", {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
  });

  res.send("Google Sheets connected successfully.");
};
