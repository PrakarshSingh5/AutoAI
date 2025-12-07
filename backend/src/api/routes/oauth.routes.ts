import { Router } from "express";
import axios from "axios";
import serviceManager from "../services/servicesManager.service";

const router = Router();

/**
 * ----------------------------------------------------------
 * STEP 1 — FRONTEND STARTS OAuth FLOW
 * User clicks: "Connect Google Sheets"
 * We redirect them to Google OAuth with ?state=userId
 * ----------------------------------------------------------
 */
router.get("/google-sheets", (req, res) => {
  const userId = req.query.userId as string;

  if (!userId) {
    return res.status(400).send("Missing userId");
  }

  const redirectUri = process.env.GOOGLE_SHEETS_REDIRECT!;
  const clientId = process.env.GOOGLE_CLIENT_ID!;

  const scopes = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive.readonly",
    "https://www.googleapis.com/auth/userinfo.email"
  ].join(" ");

  const oauthUrl =
    `https://accounts.google.com/o/oauth2/v2/auth?` +
    `client_id=${clientId}` +
    `&redirect_uri=${redirectUri}` +
    `&response_type=code` +
    `&access_type=offline` +
    `&prompt=consent` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&state=${encodeURIComponent(userId)}`;   // <----- IMPORTANT

  return res.redirect(oauthUrl);
});


/**
 * ----------------------------------------------------------
 * STEP 2 — GOOGLE → CALLBACK URL /oauth/google-sheets/callback
 * We decode state to get userId
 * We exchange ?code= for tokens
 * We store refresh_token + access_token using serviceManager
 * Then redirect user back to UI
 * ----------------------------------------------------------
 */
router.get("/google-sheets/callback", async (req, res) => {
  console.log("\n🔵 OAuth Callback Received");
  console.log("Query params:", req.query);

  try {
    const { code, state, error, error_description } = req.query;

    // Check if Google returned an error
    if (error) {
      console.error("❌ Google OAuth Error:", error);
      console.error("Error description:", error_description);
      return res.status(400).send(`
        <html>
          <body style="font-family: Arial; padding: 40px; text-align: center;">
            <h2>❌ OAuth Error</h2>
            <p><strong>Error:</strong> ${error}</p>
            <p>${error_description || 'Unknown error'}</p>
            <a href="http://localhost:5173/services" style="color: #0066cc;">← Back to Services</a>
          </body>
        </html>
      `);
    }

    // Check for authorization code
    if (!code) {
      console.error("❌ No authorization code received");
      return res.status(400).send(`
        <html>
          <body style="font-family: Arial; padding: 40px; text-align: center;">
            <h2>❌ OAuth Error</h2>
            <p>No authorization code received from Google</p>
            <a href="http://localhost:5173/services" style="color: #0066cc;">← Back to Services</a>
          </body>
        </html>
      `);
    }

    // Check for userId in state
    const userId = state as string;
    if (!userId) {
      console.error("❌ No userId found in state parameter");
      return res.status(400).send(`
        <html>
          <body style="font-family: Arial; padding: 40px; text-align: center;">
            <h2>❌ OAuth Error</h2>
            <p>User session not found. Please try connecting again.</p>
            <a href="http://localhost:5173/services" style="color: #0066cc;">← Back to Services</a>
          </body>
        </html>
      `);
    }

    console.log("✅ Authorization code received");
    console.log("✅ User ID:", userId);

    // -------- Verify user exists in database -------- //
    console.log("🔍 Verifying user exists...");
    const prisma = (await import("../../database/prismaClient")).default;

    const userExists = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!userExists) {
      console.error("❌ User not found in database:", userId);
      return res.status(400).send(`
        <html>
          <body style="font-family: Arial; padding: 40px; text-align: center;">
            <h2>❌ OAuth Error</h2>
            <p>User account not found. Please sign in again.</p>
            <a href="http://localhost:5173/signin" style="color: #0066cc;">← Back to Sign In</a>
          </body>
        </html>
      `);
    }

    console.log("✅ User verified:", userExists.email);

    // -------- exchange code for tokens -------- //
    console.log("🔄 Exchanging code for tokens...");

    const tokenRes = await axios.post(
      "https://oauth2.googleapis.com/token",
      {
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: process.env.GOOGLE_SHEETS_REDIRECT,
        grant_type: "authorization_code",
      },
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    console.log("✅ Tokens received from Google");

    const { access_token, refresh_token } = tokenRes.data;

    if (!access_token) {
      console.error("❌ No access token in response");
      throw new Error("No access token received from Google");
    }

    if (!refresh_token) {
      console.warn("⚠️  No refresh token received (user may have already authorized)");
    }

    console.log("💾 Storing credentials...");

    // -------- Store using serviceManager (with encryption) -------- //
    await serviceManager.connectService(
      userId,
      "google_sheets",
      { access_token, refresh_token: refresh_token || access_token }
    );

    console.log("✅ Credentials stored successfully");
    console.log("🔄 Redirecting to services page...\n");

    // -------- Redirect back to services page -------- //
    return res.redirect("http://localhost:5173/services");

  } catch (err: any) {
    console.error("\n❌ OAuth Callback Error:");
    console.error("Error message:", err.message);
    console.error("Error response:", err.response?.data);
    console.error("Full error:", err);

    const errorMessage = err.response?.data?.error_description || err.message || "Unknown error occurred";

    return res.status(500).send(`
      <html>
        <body style="font-family: Arial; padding: 40px; text-align: center;">
          <h2>❌ OAuth Error</h2>
          <p><strong>Error:</strong> ${errorMessage}</p>
          <p style="color: #666; font-size: 14px;">Check the server console for more details</p>
          <a href="http://localhost:5173/services" style="color: #0066cc;">← Back to Services</a>
        </body>
      </html>
    `);
  }
});


export default router;
