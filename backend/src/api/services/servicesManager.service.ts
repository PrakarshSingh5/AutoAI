import prisma from "../../database/prismaClient";
import crypto from "crypto";
import { AVAILABLE_SERVICES } from "../data/availableServices";

export interface WorkflowStep {
  action: string;
  service: string;
  type?: string;
  [key: string]: any;
}

export class ServiceManager {
  private encryptionKey: string;

  constructor() {
    this.encryptionKey = process.env.ENCRYPTION_KEY || "default_key_12345";
  }

  // AES encryption
  private encrypt(text: string): string {
    const iv = crypto.randomBytes(16);
    const key = crypto.createHash("sha256").update(this.encryptionKey).digest();
    const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);

    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");

    return iv.toString("hex") + ":" + encrypted;
  }

  private decrypt(encrypted: string): string {
    try {
      const parts = encrypted.split(":");

      if (parts.length !== 2) {
        throw new Error("Invalid encrypted format");
      }

      const [ivHex, encryptedText] = parts;

      if (!ivHex || !encryptedText) {
        throw new Error("Missing IV or encrypted text");
      }

      const iv = Buffer.from(ivHex, "hex");

      if (iv.length !== 16) {
        throw new Error("Invalid initialization vector length");
      }

      const key = crypto.createHash("sha256").update(this.encryptionKey).digest();

      const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
      let decrypted = decipher.update(encryptedText, "hex", "utf8");
      decrypted += decipher.final("utf8");

      return decrypted;
    } catch (error: any) {
      console.error("Decryption error:", error.message);
      throw new Error("Failed to decrypt credentials. Please reconnect the service.");
    }
  }

  /**
   * AVAILABLE SERVICES (Hardcoded)
   */
  async getAvailableServices() {
    return AVAILABLE_SERVICES.map((service, index) => ({
      id: index + 1,
      name: service.name,
      display_name: service.display_name,
      description: service.description,
      auth_type: service.auth_type,
      required_fields: JSON.stringify(service.required_fields),
      category: service.category,
    }));
  }

  /**
   * USER CONNECTED SERVICES
   */
  async getUserServices(userId: string) {
    const rows = await prisma.userService.findMany({
      where: { userId },
    });

    return rows.map((s) => ({
      id: s.id,
      service_name: s.serviceName,
      status: s.status,
      connected_at: s.connectedAt,
    }));
  }

  /**
   * CONNECT A SERVICE
   */
  async connectService(
    userId: string,
    serviceName: string,
    credentials: Record<string, any>,
    config: Record<string, any> = {}
  ) {
    // FIND SERVICE METADATA
    const serviceMeta = AVAILABLE_SERVICES.find(
      (s) => s.name === serviceName
    );
    if (!serviceMeta) throw new Error(`Service ${serviceName} not supported`);

    // CHECK REQUIRED FIELDS
    for (const field of serviceMeta.required_fields) {
      if (!credentials[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // ENCRYPT CREDENTIALS
    const encrypted = this.encrypt(JSON.stringify(credentials));

    // UPsert based on composite key
    const result = await prisma.userService.upsert({
      where: {
        userId_serviceName: { userId, serviceName },
      },
      update: {
        credentials: encrypted,
        config: JSON.stringify(config),
        status: "active",
      },
      create: {
        userId,
        serviceName,
        credentials: encrypted,
        config: JSON.stringify(config),
        status: "active",
      },
    });

    return {
      service_name: serviceName,
      display_name: serviceMeta.display_name,
      status: result.status,
    };
  }

  /**
   * GET DECRYPTED CREDS
   */
  async getServiceCredentials(userId: string, serviceName: string) {
    const row = await prisma.userService.findFirst({
      where: { userId, serviceName },
    });

    if (!row) return null;

    return JSON.parse(this.decrypt(row.credentials));
  }

  /**
   * REFRESH GOOGLE OAUTH TOKEN
   */
  async refreshGoogleToken(userId: string, serviceName: string) {
    const row = await prisma.userService.findFirst({
      where: { userId, serviceName },
    });

    if (!row) {
      throw new Error("Service not connected");
    }

    const credentials = JSON.parse(this.decrypt(row.credentials));

    if (!credentials.refresh_token) {
      throw new Error("No refresh token available. Please reconnect the service.");
    }

    try {
      // Import axios dynamically
      const axios = (await import("axios")).default;

      // Exchange refresh token for new access token
      const response = await axios.post(
        "https://oauth2.googleapis.com/token",
        {
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          refresh_token: credentials.refresh_token,
          grant_type: "refresh_token",
        }
      );

      const { access_token } = response.data;

      // Update credentials with new access token (keep refresh token)
      const updatedCredentials = {
        ...credentials,
        access_token,
      };

      const encrypted = this.encrypt(JSON.stringify(updatedCredentials));

      await prisma.userService.update({
        where: {
          userId_serviceName: { userId, serviceName },
        },
        data: {
          credentials: encrypted,
        },
      });

      return updatedCredentials;
    } catch (error: any) {
      console.error("Token refresh error:", error.response?.data || error.message);
      throw new Error("Failed to refresh token. Please reconnect the service.");
    }
  }

  /**
   * IS CONNECTED?
   */
  async isServiceConnected(userId: string, serviceName: string) {
    return (
      (await prisma.userService.count({
        where: { userId, serviceName },
      })) > 0
    );
  }

  /**
   * DISCONNECT SERVICE - Delete from database
   */
  async disconnectService(userId: string, serviceName: string) {
    return prisma.userService.deleteMany({
      where: { userId, serviceName },
    });
  }

  /**
   * MAP SERVICE NAME USED IN WORKFLOW STEPS
   */
  mapServiceNameToIntegration(name: string) {
    const mapping: Record<string, string> = {
      gmail: "gmail",
      slack: "slack",
      "google sheets": "google_sheets",
      "google_sheets": "google_sheets",
      webhook: "webhook",
    };

    return mapping[name.toLowerCase()];
  }

  getRequiredServices(steps: WorkflowStep[]): string[] {
    const set = new Set<string>();

    for (const step of steps) {
      const mapped = this.mapServiceNameToIntegration(step.service);
      if (mapped) set.add(mapped);
    }

    return Array.from(set);
  }
}

const serviceManager = new ServiceManager();
export default serviceManager;
