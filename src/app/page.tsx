'use client'

import { useState, useEffect } from 'react'

type Task = {
  id: string
  created_at: string
  status: string
  user_prompt: string
  plan: any
  summary: string
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(false)
  const [prompt, setPrompt] = useState('Scan the repo and open a GitHub issue listing any TODO comments found')

  const fetchTasks = async () => {
    const res = await fetch('/api/tasks/list')
    const data = await res.json()
    if (data.ok) setTasks(data.tasks)
  }

  useEffect(() => { fetchTasks() }, [])

  const handleRun = async () => {
    setLoading(true)
    // 1. Create task
    const createRes = await fetch('/api/tasks/create', { method: 'POST' })
    const createData = await createRes.json()
    if (!createData.ok) { setLoading(false); return }

    const task_id = createData.task.id
    await fetchTasks()

    // 2. Run agent
    const runRes = await fetch('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id, user_prompt: prompt }),
    })
    const runData = await runRes.json()
    console.log('Run result:', runData)

    await fetchTasks()
    setLoading(false)
  }

  return (
    <main style={{ fontFamily: 'monospace', maxWidth: 800, margin: '40px auto', padding: '0 20px' }}>
      <h1>🌺 Hibiscus Operator</h1>

      <div style={{ margin: '24px 0' }}>
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          rows={3}
          style={{ width: '100%', padding: 8, fontSize: 14, marginBottom: 8 }}
        />
        <button onClick={handleRun} disabled={loading} style={{ padding: '8px 20px', cursor: 'pointer' }}>
          {loading ? 'Running...' : '▶ Run Hibiscus'}
        </button>
      </div>

      <h2>Recent Tasks</h2>
      {tasks.length === 0 && <p>No tasks yet.</p>}
      {tasks.map(task => (
        <div key={task.id} style={{ border: '1px solid #ccc', borderRadius: 6, padding: 16, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <strong>{task.user_prompt}</strong>
            <span style={{ color: task.status === 'complete' ? 'green' : task.status === 'failed' ? 'red' : 'orange' }}>
              {task.status}
            </span>
          </div>
          {task.plan && (
            <ol style={{ margin: '8px 0 0 16px' }}>
              {(typeof task.plan === 'string' ? JSON.parse(task.plan) : task.plan).steps?.map((s: any, i: number) => (
                <li key={i}><strong>{s.tool}</strong> — {s.description}</li>
              ))}
            </ol>
          )}
          <div style={{ fontSize: 11, color: '#999', marginTop: 8 }}>{task.id}</div>
        </div>
      ))}
    </main>
  )
}
