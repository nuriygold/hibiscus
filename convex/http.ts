import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { mcp } from "./vibeflow_mcp";
import { bearerAuth } from "@vibeflowai/convex-mcp";
import { registerGeneratedWebhookRoutes } from "./webhooks";

const http = httpRouter();

auth.addHttpRoutes(http);

// Register generated webhook routes
registerGeneratedWebhookRoutes(http);

// Register MCP tool routes
mcp.addHttpRoutes(http, {
  auth: bearerAuth({
    env: "MCP_AUTH_TOKEN",
    optional: true,
  }),
});

export default http;