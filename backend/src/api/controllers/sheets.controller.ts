import { Request, Response } from "express";
import serviceManager from "../services/servicesManager.service";
import axios from "axios";

export const getUserSpreadsheets = async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
        res.status(401).json({ error: "Unauthorized" });
        return;
    }

    try {
        // Get Google Sheets credentials
        let credentials = await serviceManager.getServiceCredentials(
            userId,
            "google_sheets"
        );

        if (!credentials) {
            res.status(404).json({ error: "Google Sheets not connected. Please connect your Google account first." });
            return;
        }

        // Helper function to fetch spreadsheets
        const fetchSpreadsheets = async (accessToken: string) => {
            return await axios.get(
                "https://www.googleapis.com/drive/v3/files",
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                    },
                    params: {
                        q: "mimeType='application/vnd.google-apps.spreadsheet'",
                        fields: "files(id, name, createdTime, modifiedTime)",
                        orderBy: "modifiedTime desc",
                        pageSize: 50,
                    },
                }
            );
        };

        try {
            // Try with current access token
            const response = await fetchSpreadsheets(credentials.access_token);
            res.json(response.data.files || []);
        } catch (apiError: any) {
            // If 401, token expired - refresh and retry
            if (apiError.response?.status === 401) {
                console.log("Access token expired, refreshing...");

                try {
                    // Refresh the token
                    credentials = await serviceManager.refreshGoogleToken(userId, "google_sheets");

                    // Retry with new token
                    const response = await fetchSpreadsheets(credentials.access_token);
                    res.json(response.data.files || []);
                } catch (refreshError: any) {
                    console.error("Token refresh failed:", refreshError.message);
                    res.status(401).json({
                        error: "Session expired. Please reconnect your Google Sheets account.",
                        reconnect: true
                    });
                }
            } else {
                throw apiError;
            }
        }
    } catch (error: any) {
        console.error("Error fetching spreadsheets:", error.response?.data || error.message);

        // Check if it's a decryption error
        if (error.message && error.message.includes("decrypt")) {
            res.status(400).json({
                error: "Failed to decrypt credentials. Please reconnect your Google Sheets account.",
                reconnect: true
            });
            return;
        }

        res.status(500).json({ error: error.message || "Failed to fetch spreadsheets" });
    }
};
