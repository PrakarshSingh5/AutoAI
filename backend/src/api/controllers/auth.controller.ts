import { Request, Response } from "express";
import authService from "../services/auth.service";

export const register = async (req: Request, res: Response) => {
  try {
    const user = await authService.register(req.body);
    res.json({ success: true, user });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const result = await authService.login(req.body);

    // Set cookie with token
    res.cookie("token", result.token, {
      httpOnly: true, // Prevents JavaScript access (XSS protection)
      secure: process.env.NODE_ENV === "production", // HTTPS only in production
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", // Cross-site in production
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // Don't send token in response body anymore (it's in the cookie)
    res.json({ success: true, user: result.user });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
};

export const logout = async (_req: Request, res: Response) => {
  try {
    // Clear the cookie
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    res.json({ success: true, message: "Logged out successfully" });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
};

export const deleteAccount = async (req: Request, res: Response) => {
  try {
    // @ts-ignore
    const userId = req.user.id; // Fixed: middleware sets req.user.id, not req.user.userId
    await authService.deleteAccount(userId);

    // Clear the cookie after deleting account
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    res.json({ success: true, message: "Account deleted successfully" });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
};
