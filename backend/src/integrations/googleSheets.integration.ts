import axios from "axios";

export interface SheetsCredentials {
  access_token: string;
  spreadsheet_id?: string;
  [key: string]: any;
}

export default class GoogleSheetsIntegration {
  private credentials: SheetsCredentials;

  constructor(credentials: SheetsCredentials) {
    this.credentials = credentials;
  }

  async appendRow(
    spreadsheetId: string,
    range: string,
    values: any[]
  ): Promise<{ success: boolean; [key: string]: any }> {
    try {
      const response = await axios.post(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=RAW`,
        {
          values: [values],
        },
        {
          headers: {
            Authorization: `Bearer ${this.credentials.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );

      return {
        success: true,
        updatedRange: response.data.updates.updatedRange,
        updatedRows: response.data.updates.updatedRows,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error?.response?.data || error.message,
      };
    }
  }

  async readRows(
    spreadsheetId: string,
    range: string
  ): Promise<{ success: boolean; rows?: any[]; error?: string }> {
    try {
      const response = await axios.get(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
        {
          headers: {
            Authorization: `Bearer ${this.credentials.access_token}`,
          },
        }
      );

      return {
        success: true,
        rows: response.data.values || [],
      };
    } catch (error: any) {
      return {
        success: false,
        error: error?.response?.data || error.message,
      };
    }
  }
}
