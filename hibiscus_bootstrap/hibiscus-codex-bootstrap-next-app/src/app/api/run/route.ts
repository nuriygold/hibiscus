import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const llm = new OpenAI({
  apiKey: process.env.FEATHERLESS_API_KEY!,
  baseURL: 'https://api.featherless.ai/v1',
})

export async function POST(req: NextRequest) {
  const { task_id, user_prompt } = await req.json()

  if (!task_id || !user_prompt) {
    return NextResponse.json({ ok: false, error: 'task_id and user_prompt are required' }, { status: 400 })
  }

  await supabase
    .from('agent_tasks')
    .update({ status: 'running' })
    .eq('id', task_id)

  try {
    const completion = await llm.chat.completions.create({
      model: 'Qwen/Qwen3-235B-A22B',
      messages: [
        {
          role: 'system',
          content: `You are Hibiscus, an operator agent. Given a user prompt, respond with a JSON plan of steps to complete the task. Format: { "steps": [ { "tool": "string", "description": "string" } ] }. Only output valid JSON.`,
        },
        { role: 'user', content: user_prompt },
      ],
    })

    const raw = completion.choices[0].message.content ?? '{}'
    const cleaned = raw.replace(/^```json\n?/, '').replace(/```$/, '').trim()
    const plan = JSON.parse(cleaned)

    await supabase
      .from('agent_tasks')
      .update({ status: 'complete', plan, summary: user_prompt })
      .eq('id', task_id)

    return NextResponse.json({ ok: true, plan })
  } catch (err: any) {
    await supabase
      .from('agent_tasks')
      .update({ status: 'failed', summary: err.message })
      .eq('id', task_id)

    return NextResponse.json({ ok: false, error: err.message }, { status: 500 })
  }
}
