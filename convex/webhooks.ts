import type { httpRouter } from "convex/server";

import { httpAction } from "./_generated/server";
      import { internal } from "./_generated/api";

      type HttpRouterInstance = ReturnType<typeof httpRouter>;

      export function registerGeneratedWebhookRoutes(http: HttpRouterInstance) {
http.route({
  path: '/run-hibiscus',
  method: 'POST',
  handler: httpAction(async (ctx, request) => {
    console.log('📥 Webhook received:', 'run-hibiscus', 'POST');
  
    try {
      const requestUrl = new URL(request.url);
    // No authentication required

      const contentType = request.headers.get('content-type');
      let body;
    
      if (contentType?.includes('application/json')) {
        body = await request.json();
      } else if (contentType?.includes('application/x-www-form-urlencoded')) {
        const formData = await request.formData();
        body = Object.fromEntries(formData.entries());
      } else {
        body = await request.text();
      }

      const headers = Object.fromEntries(request.headers.entries());
      const query = Object.fromEntries(requestUrl.searchParams.entries());
      let flowResult: any = null;

      console.log('📋 Webhook payload (Run Hibiscus Webhook):', {
        path: 'run-hibiscus',
        method: 'POST',
        headers,
        query,
        body
      });

    flowResult = await ctx.runAction(
      internal.actions.processFlow_node_1777273741483_vscz499,
      {
        input: {
          body,
          headers,
          query,
          method: request.method,
          path: 'run-hibiscus',
          url: request.url
        },
      }
    );

    return new Response(JSON.stringify({
      success: true,
      result: flowResult,
      timestamp: new Date().toISOString()
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
    
    } catch (error) {
      console.error('❌ Webhook error (run-hibiscus):', error);
      return new Response(JSON.stringify({
        error: 'Webhook processing failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }),
});
      }