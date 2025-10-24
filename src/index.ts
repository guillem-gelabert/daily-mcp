#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { DailyApiClient } from "./daily-api.js";

class DailyMcpServer {
  private server: Server;
  private dailyClient: DailyApiClient;

  constructor() {
    this.server = new Server(
      {
        name: "daily-mcp-server",
        version: "1.0.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // Get API key from environment variable
    const apiKey = process.env.DAILY_API_KEY;
    if (!apiKey) {
      throw new Error("DAILY_API_KEY environment variable is required");
    }

    this.dailyClient = new DailyApiClient(apiKey);
    this.setupToolHandlers();
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: "get_user_info",
            description: "Get information about the Daily user account",
            inputSchema: {
              type: "object",
              properties: {},
            },
          },
          {
            name: "get_activities",
            description: "Get list of activities from Daily",
            inputSchema: {
              type: "object",
              properties: {
                includeArchivedActivities: {
                  type: "boolean",
                  description: "Whether to include archived activities",
                  default: true,
                },
              },
            },
          },
          {
            name: "get_summary",
            description: "Get time summary for activities within a date range",
            inputSchema: {
              type: "object",
              properties: {
                start: {
                  type: "string",
                  description:
                    "Start date in ISO 8601 format (e.g., 2025-01-01)",
                },
                end: {
                  type: "string",
                  description: "End date in ISO 8601 format (e.g., 2025-01-31)",
                },
                includeArchivedActivities: {
                  type: "boolean",
                  description: "Whether to include archived activities",
                  default: true,
                },
              },
              required: ["start", "end"],
            },
          },
          {
            name: "get_timesheet",
            description: "Get detailed timesheet data for a date range",
            inputSchema: {
              type: "object",
              properties: {
                start: {
                  type: "string",
                  description:
                    "Start date in ISO 8601 format (e.g., 2025-01-01)",
                },
                end: {
                  type: "string",
                  description: "End date in ISO 8601 format (e.g., 2025-01-31)",
                },
                includeArchivedActivities: {
                  type: "boolean",
                  description: "Whether to include archived activities",
                  default: true,
                },
              },
              required: ["start", "end"],
            },
          },
          {
            name: "add_activities",
            description: "Add new activities to Daily",
            inputSchema: {
              type: "object",
              properties: {
                activities: {
                  type: "array",
                  description: "Array of activities to add",
                  items: {
                    type: "object",
                    properties: {
                      name: {
                        type: "string",
                        description: "Name of the activity",
                      },
                      group: {
                        type: "string",
                        description: "Group name (optional)",
                      },
                    },
                    required: ["name"],
                  },
                },
                archiveExistingActivities: {
                  type: "boolean",
                  description: "Whether to archive existing activities",
                  default: false,
                },
              },
              required: ["activities"],
            },
          },
        ],
      };
    });

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args = {} } = request.params;

      try {
        switch (name) {
          case "get_user_info":
            const userInfo = await this.dailyClient.getUser();
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(userInfo, null, 2),
                },
              ],
            };

          case "get_activities":
            const activities = await this.dailyClient.getActivities(
              (args as any).includeArchivedActivities ?? true
            );
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(activities, null, 2),
                },
              ],
            };

          case "get_summary":
            if (!(args as any).start || !(args as any).end) {
              throw new Error("start and end dates are required");
            }
            const summary = await this.dailyClient.getSummary(
              (args as any).start,
              (args as any).end,
              (args as any).includeArchivedActivities ?? true
            );
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(summary, null, 2),
                },
              ],
            };

          case "get_timesheet":
            if (!(args as any).start || !(args as any).end) {
              throw new Error("start and end dates are required");
            }
            const timesheet = await this.dailyClient.getTimesheet(
              (args as any).start,
              (args as any).end,
              (args as any).includeArchivedActivities ?? true
            );
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(timesheet, null, 2),
                },
              ],
            };

          case "add_activities":
            if (
              !(args as any).activities ||
              !Array.isArray((args as any).activities)
            ) {
              throw new Error("activities array is required");
            }
            const result = await this.dailyClient.addActivities(
              (args as any).activities,
              (args as any).archiveExistingActivities ?? false
            );
            return {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(result, null, 2),
                },
              ],
            };

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: `Error: ${
                error instanceof Error ? error.message : String(error)
              }`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("Daily MCP server running on stdio");
  }
}

const server = new DailyMcpServer();
server.run().catch(console.error);
