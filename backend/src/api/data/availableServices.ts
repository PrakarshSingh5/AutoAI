export const AVAILABLE_SERVICES = [
  {
    name: "gmail",
    display_name: "Gmail",
    description: "Send and receive emails",
    auth_type: "oauth",
    required_fields: ["client_id", "client_secret", "refresh_token"],
    category: "email",
  },
  {
    name: "google_sheets",
    display_name: "Google Sheets",
    description: "Read & write spreadsheets",
    auth_type: "oauth",
    required_fields: ["access_token", "refresh_token"],
    category: "productivity",
  },
  {
    name: "slack",
    display_name: "Slack",
    description: "Send Slack messages",
    auth_type: "token",
    required_fields: ["bot_token", "channel_id"],
    category: "communication",
  },
  {
    name: "webhook",
    display_name: "Webhook",
    description: "Trigger or receive HTTP calls",
    auth_type: "none",
    required_fields: ["url"],
    category: "developer",
  },
];
