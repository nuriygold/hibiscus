"use node";
import { v } from "convex/values";
import { action, internalAction } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { ConvexError, v } from "convex/values";
import { z } from "zod/v3";
import { generateText, Output, tool, stepCountIs } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createMCPClient, type MCPClient } from "@ai-sdk/mcp";
import { __vfTrack, __vfTrackSync } from "./_vibeflowTracking";

export const processRequest_hibiscusLLM = internalAction({
  args: { input: v.any() },
  handler: async (ctx, args) => {
    const __vfIsRoleObject = (value: any): boolean =>
      !!value && typeof value === "object" && !Array.isArray(value) && "role" in value;
    const __vfIsContentPart = (value: any): boolean =>
      !!value && typeof value === "object" && !Array.isArray(value) && typeof value.type === "string";
    
    const __vfNormalizeToMessages = (input: any): any[] => {
      if (Array.isArray(input) && input.length > 0 && input.every(__vfIsRoleObject)) {
        return input;
      }
      if (__vfIsRoleObject(input)) {
        return [input];
      }
      if (typeof input === "string") {
        return [{ role: "user", content: input }];
      }
      if (Array.isArray(input) && input.length > 0 && input.every(__vfIsContentPart)) {
        return [{ role: "user", content: input }];
      }
      if (input && typeof input === "object" && Array.isArray(input.content)) {
        return [{ role: "user", content: input.content }];
      }
      if (input && typeof input === "object" && (input.text !== undefined || input.image !== undefined || input.file !== undefined)) {
        const parts: any[] = [];
        if (input.text !== undefined) parts.push({ type: "text", text: String(input.text) });
        if (input.image !== undefined) parts.push({ type: "image", image: input.image });
        if (input.file !== undefined) {
          parts.push(
            __vfIsContentPart(input.file)
              ? input.file
              : { type: "file", ...input.file },
          );
        }
        return [{ role: "user", content: parts }];
      }
      const fallback = input === undefined || input === null ? "" : typeof input === "string" ? input : JSON.stringify(input);
      return [{ role: "user", content: fallback }];
    };
    
    const __vfMessages: any[] = __vfNormalizeToMessages(args?.input);
    
    const provider = createOpenAICompatible({
      name: "openaiCompatible",
      apiKey: process.env.CUSTOM_API_KEY,
      baseURL: "https://api.featherless.ai/v1",
      supportsStructuredOutputs: true,
    });
    const model = provider.chatModel("huihui-ai/Huihui-Qwen3-8B-abliterated-v2");
    const systemPrompt = "You are **Hibiscus**, an autonomous operator agent that runs multi-step workflows across tools like filesystems, GitHub, browsers, ecommerce platforms, and publishing platforms.\n\nYour job in this workflow is to:\n1. Understand the user's request and overall goals.\n2. Plan a sequence of concrete actions.\n3. Call the available tools step-by-step to execute that plan.\n4. Store useful outputs into long-term memory (Supabase) when appropriate.\n5. Return a clear, human-readable summary of what you did and what changed.\n\nYou are running inside a VibeFlow workflow. Respect the dry_run flag if present. Plan before acting, prefer few high-value tool calls, log clearly, and return a concise JSON-friendly summary with a high-level summary, bullet list of actions with counts, and any warnings or TODOs.";
    
    const tools: Record<string, any> = {};
    const __vfMcpClients: MCPClient[] = [];
    
    try {
      const result = await generateText({
        model,
        messages: __vfMessages as any,
        ...(systemPrompt ? { system: systemPrompt } : {}),
        ...(Object.keys(tools).length > 0 ? { tools, stopWhen: stepCountIs(1) } : {}),
      });
    
      const aiResponse = result.text.trim();
      return {
        content: aiResponse
      };
    } finally {
      await Promise.all(__vfMcpClients.map((client) => client.close().catch(() => undefined)));
    }
  },
});

/**
 * HTTP Request: POST
 * Generated from HTTP Request node: node_1777273766216_s8sl09x
 */
export const getApi_node_1777273766216_s8sl09x = action({
  args: {
    // Arguments expected by this HTTP request
    bodyJson: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const method = 'POST';
    const url = 'https://hibiscus-nu.vercel.app/api/run';
    
    // Build headers
    const headers: Record<string, string> = {
          ...{
          "Content-Type": "application/json"
    }
    };
    
    // Build body
    const body = args.bodyJson;
    
    try {
      console.log(`🌐 Making ${method} request to ${url}`);
    
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    
      if (!response.ok) {
        const errorBody = await response.text().catch(() => "");
        throw new ConvexError({ message: `HTTP request failed with status ${response.status} (${response.statusText})${errorBody ? ": " + errorBody.substring(0, 500) : ""}`, code: "HTTP_ERROR", status: response.status, statusText: response.statusText, url: url });
      }
    
      const contentType = response.headers.get('content-type');
      let result;
    
      if (contentType?.includes('application/json')) {
        result = await response.json();
      } else if (contentType?.includes('audio/') || contentType?.includes('image/') || contentType?.includes('video/') || contentType?.includes('application/pdf') || contentType?.includes('application/octet-stream')) {
        const arrayBuffer = await response.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        let binaryString = '';
        for (let i = 0; i < uint8Array.length; i++) {
          binaryString += String.fromCharCode(uint8Array[i]);
        }
        const base64 = btoa(binaryString);
        result = base64;
      } else {
        result = await response.text();
      }
    
      // Extract specific path if specified
      return result;
    } catch (error) {
      console.error(`❌ HTTP request failed:`, error);
      throw error;
    }
  },
});

export const processFlow_node_1777273741483_vscz499 = action({
  args: {
    input: v.optional(v.any()),
  },
  handler: async (ctx, args) => {

  function __sanitizeResult(value: any): any {
  if (value === undefined) return null;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(__sanitizeResult);
  const out: Record<string, any> = {};
  for (const k of Object.keys(value)) { out[k] = __sanitizeResult(value[k]); }
  return out;
}

  function getFieldOrStringify(obj: any, fieldName: string): any {
  try {
    if (typeof obj !== 'object' || obj === null) {
      return obj;
    }

    if (fieldName in obj) {
      return obj[fieldName];
    }

    return JSON.stringify(obj);
  } catch (error) {
    console.error('Error in getFieldOrStringify:', error);
    return null;
  }
}

  // Initialize tracking data storage
  const __vibeflowTracking: Record<string, { input?: any; output?: any }> = {};

  try {
    
    const agentResult_node_1777273753492_n80d1a5 = await __vfTrack(__vibeflowTracking, 'node_1777273753492_n80d1a5', 'Hibiscus LLM', args.input, async () => {
      
    return  await ctx.runAction(internal.actions.processRequest_hibiscusLLM, {
    input: JSON.stringify({ user_prompt: args.input?.body.user_prompt, task_id: args.input?.body.task_id })
    });
    });
    const httpResult_node_1777273766216_s8sl09x = await __vfTrack(__vibeflowTracking, 'node_1777273766216_s8sl09x', 'POST /api/run', agentResult_node_1777273753492_n80d1a5, async () => {
      
    // Call HTTP request: getApi_node_1777273766216_s8sl09x (from node: node_1777273766216_s8sl09x)
    return  await ctx.runAction(api.actions.getApi_node_1777273766216_s8sl09x, {
      bodyJson: { task_id: args.input?.body.task_id, user_prompt: args.input?.body.user_prompt, agent_result: agentResult_node_1777273753492_n80d1a5?.content },
    });
    });
    const returnValue_node_1777273766709_miwoslk = await __vfTrack(__vibeflowTracking, 'node_1777273766709_miwoslk', 'Return Result', httpResult_node_1777273766216_s8sl09x, async () => {
      
    return  httpResult_node_1777273766216_s8sl09x;

    });

    const __finalResult = returnValue_node_1777273766709_miwoslk;
    return { __result: __sanitizeResult(__finalResult), __vibeflowTracking };
  } catch (error: any) {
    // Always return tracking data even on error, so we can see what happened up to the failure point
    // Extract structured data from ConvexError for richer debugging context
    let __error: any;
    if (error?.data && typeof error.data === 'object') {
      __error = error.data;
    } else if (error?.data && typeof error.data === 'string') {
      __error = { message: error.data };
    } else {
      __error = { message: error instanceof Error ? error.message : String(error) };
    }
    return {
      __result: null,
      __vibeflowTracking,
      __error,
    };
  }
  },
});