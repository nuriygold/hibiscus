import OpenAI from "openai";

export async function GET() {
  const client = new OpenAI({
    apiKey: process.env.FEATHERLESS_API_KEY,
    baseURL: process.env.FEATHERLESS_BASE_URL,
  });

  const response = await client.chat.completions.create({
    model: process.env.FEATHERLESS_MODEL!,
    messages: [
      { role: "system", content: "You are Hibiscus, an operator agent." },
      { role: "user", content: "Reply with one short sentence confirming you are online." }
    ],
  });

  return Response.json({
    ok: true,
    model: process.env.FEATHERLESS_MODEL,
    message: response.choices[0]?.message?.content ?? "",
  });
}
