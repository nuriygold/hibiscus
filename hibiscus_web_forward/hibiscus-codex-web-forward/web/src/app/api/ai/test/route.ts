import OpenAI from "openai";

export async function GET() {
  const client = new OpenAI({
    apiKey: process.env.FEATHERLESS_API_KEY,
    baseURL: "https://api.featherless.ai/v1",
  });

  const response = await client.chat.completions.create({
    model: "huihui-ai/Huihui-Qwen3-8B-abliterated-v2",
    messages: [
      { role: "system", content: "You are Hibiscus." },
      { role: "user", content: "Say hello." },
    ],
  });

  return Response.json({
    ok: true,
    model: "huihui-ai/Huihui-Qwen3-8B-abliterated-v2",
    message: response.choices[0]?.message?.content ?? "",
  });
}
