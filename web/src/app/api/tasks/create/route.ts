import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("agent_tasks")
    .insert([
      {
        status: "queued",
        user_prompt: "Test Hibiscus run",
        summary: "Initial task creation test",
      },
    ])
    .select();

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }

  return Response.json({
    ok: true,
    task: data?.[0] ?? null,
  });
}
