import { useState, useEffect, useRef } from "react";
import { Loader2, Play, X, Terminal, CheckCircle2, AlertCircle, ListTodo } from "lucide-react";
import { useAction } from "convex/react";
import { api } from "../../convex/_generated/api";

type Task = {
  id: string
  created_at: string
  status: string
  user_prompt: string
  plan: any
  summary: string
}

export default function HomePage() {
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [selectedStepIndex, setSelectedStepIndex] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Tasks state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isTasksLoading, setIsTasksLoading] = useState(false);

  const runHibiscus = useAction(api.actions.processFlow_node_1777273741483_vscz499);

  const abortControllerRef = useRef<AbortController | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const WORKFLOW_STEPS = [
    { title: "Initialize Workflow", detail: "Setting up task context and preparing agent environment." },
    { title: "Analyze Constraints", detail: "Extracting prompt requirements, dry_run flags, and goals." },
    { title: "Plan Sequence", detail: "Generating a numbered action plan before execution." },
    { title: "Execute Tool Calls", detail: "Invoking filesystem, github, or browser tools." },
    { title: "Wait for Responses", detail: "Awaiting outputs from external servers and APIs." },
    { title: "Process Outputs", detail: "Storing reusable markdown to memory and parsing logs." },
    { title: "Generate Summary", detail: "Drafting the final JSON-friendly human-readable report." }
  ];

  const fetchTasks = async () => {
    setIsTasksLoading(true);
    try {
      const res = await fetch('https://hibiscus-nu.vercel.app/api/tasks/list');
      const data = await res.json();
      if (data.ok) setTasks(data.tasks);
    } catch (err) {
      console.error("Failed to fetch tasks:", err);
    } finally {
      setIsTasksLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    let msgInterval: number;

    if (isLoading) {
      // Focus cancel button for accessibility
      cancelButtonRef.current?.focus();
      
      let msgIndex = 0;
      setCurrentStepIndex(0);
      setSelectedStepIndex(null);

      // Rotate messages every 6.5 seconds
      msgInterval = window.setInterval(() => {
        msgIndex++;
        if (msgIndex < WORKFLOW_STEPS.length) {
          setCurrentStepIndex(msgIndex);
        }
      }, 6500);
    }

    return () => {
      clearInterval(msgInterval);
    };
  }, [isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setResult(null);
    setError(null);
    setCurrentStepIndex(0);
    setSelectedStepIndex(null);
    
    abortControllerRef.current = new AbortController();
    
    try {
      // 1. Create task first
      const createRes = await fetch('https://hibiscus-nu.vercel.app/api/tasks/create', { method: 'POST' });
      const createData = await createRes.json();
      if (!createData.ok) {
        throw new Error("Failed to create task on backend.");
      }
      
      const taskId = createData.task.id;
      
      // Update tasks list to show the newly created pending task
      await fetchTasks();

      // 2. Trigger VibeFlow agent via Convex Action
      const data = await Promise.race([
        runHibiscus({
          input: {
            body: {
              user_prompt: prompt,
              task_id: taskId
            }
          }
        }),
        new Promise((_, reject) => {
          if (abortControllerRef.current?.signal.aborted) {
            reject(new DOMException("Aborted", "AbortError"));
          }
          abortControllerRef.current?.signal.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        })
      ]);

      setResult(data);
      setCurrentStepIndex(WORKFLOW_STEPS.length - 1);
      
      // Return focus to result container
      setTimeout(() => resultRef.current?.focus(), 100);
      
      // Refetch tasks again to show the completed result
      await fetchTasks();
      
    } catch (err: any) {
      if (err.name === "AbortError") {
        setError("Workflow execution was canceled by user.");
      } else {
        setError(err.message || "An unexpected error occurred during execution.");
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    // Return focus to input when canceled
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-6 md:p-12 flex flex-col items-center selection:bg-emerald-500/30">
      <div className="w-full max-w-3xl flex flex-col gap-8 mt-12">
        {/* Header */}
        <header className="flex items-center gap-4 border-b border-slate-800 pb-6 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 shadow-lg shadow-emerald-500/10">
            <Terminal className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-50">Hibiscus Operator</h1>
            <p className="text-slate-400 text-sm mt-1">Autonomous multi-step workflow agent</p>
          </div>
        </header>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 animate-in fade-in duration-700">
          <label htmlFor="prompt-input" className="sr-only">Enter your prompt for Hibiscus</label>
          <div className="relative group">
            <textarea
              id="prompt-input"
              ref={inputRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isLoading}
              placeholder="E.g., Scan the project folder and summarize the top 3 projects into markdown..."
              className="w-full min-h-[160px] bg-slate-900 border border-slate-800 rounded-xl p-5 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 resize-y transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg leading-relaxed shadow-inner"
              aria-disabled={isLoading}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!prompt.trim() || isLoading}
              className="group flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-lg font-medium transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-900/50"
            >
              <Play className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
              <span>Run Agent</span>
            </button>
          </div>
        </form>

        {/* Loading State */}
        {isLoading && (
          <div 
            className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 animate-in fade-in slide-in-from-bottom-4 duration-500 shadow-xl backdrop-blur-sm"
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <div className="flex items-start justify-between gap-4 mb-6 pb-6 border-b border-slate-800">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full" />
                  <Loader2 className="w-8 h-8 text-emerald-400 animate-spin relative z-10" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-slate-200">Executing Workflow</h3>
                  <p className="text-emerald-400/80 text-sm font-mono mt-1 h-5">{WORKFLOW_STEPS[currentStepIndex].title}...</p>
                </div>
              </div>
              <button
                ref={cancelButtonRef}
                onClick={handleCancel}
                aria-label="Cancel execution"
                className="flex items-center gap-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 px-3 py-1.5 rounded-md transition-colors text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-slate-900"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
               {/* Stepper column */}
               <div className="md:col-span-2 flex flex-col relative space-y-1">
                  <div className="absolute left-[19px] top-6 bottom-6 w-0.5 bg-slate-800" />
                  
                  {WORKFLOW_STEPS.map((step, index) => {
                    const isPast = index < currentStepIndex;
                    const isCurrent = index === currentStepIndex;
                    const isSelected = (selectedStepIndex === index) || (selectedStepIndex === null && isCurrent);
                    
                    return (
                      <button
                        key={index}
                        disabled={!(isPast || isCurrent)}
                        onClick={() => {
                          if (isCurrent) setSelectedStepIndex(null);
                          else setSelectedStepIndex(index);
                        }}
                        className={`w-full text-left relative flex items-center gap-4 z-10 transition-colors p-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/50 ${
                           isSelected ? "bg-slate-800/50" : (isPast || isCurrent) ? "hover:bg-slate-800/30" : "opacity-40 grayscale cursor-not-allowed"
                        }`}
                        aria-current={isCurrent ? "step" : undefined}
                      >
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${
                          isPast ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" :
                          isCurrent ? "bg-emerald-500 border-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse" :
                          "bg-slate-900 border-slate-700 text-slate-600"
                        }`}>
                          {isPast ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="text-[10px] font-bold">{index + 1}</span>}
                        </div>
                        
                        <span className={`text-sm font-medium ${
                          isCurrent ? "text-emerald-400" :
                          isPast ? "text-slate-300" :
                          "text-slate-500"
                        }`}>
                          {step.title}
                        </span>
                      </button>
                    );
                  })}
               </div>
               
               {/* Detail/Log column */}
               <div className="md:col-span-3 bg-slate-950 border border-slate-800 rounded-lg p-5 shadow-inner min-h-[220px]">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                     <h4 className="text-slate-300 font-medium flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-slate-500" />
                        {WORKFLOW_STEPS[selectedStepIndex !== null ? selectedStepIndex : currentStepIndex].title}
                     </h4>
                     {selectedStepIndex !== null && selectedStepIndex !== currentStepIndex && (
                        <span className="text-[10px] uppercase tracking-wider bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-bold">
                          Viewing Past Step
                        </span>
                     )}
                  </div>
                  <div className="font-mono text-sm text-slate-400 space-y-3">
                    <p className="text-emerald-500/80">&gt; Invoking phase handlers...</p>
                    <p className="text-slate-300">{WORKFLOW_STEPS[selectedStepIndex !== null ? selectedStepIndex : currentStepIndex].detail}</p>
                    {(selectedStepIndex !== null ? selectedStepIndex : currentStepIndex) < currentStepIndex && (
                       <div className="flex items-center gap-2 text-emerald-400 mt-4 pt-4 border-t border-slate-800/50">
                         <CheckCircle2 className="w-4 h-4" />
                         <span>Phase completed successfully.</span>
                       </div>
                    )}
                    {(selectedStepIndex !== null ? selectedStepIndex : currentStepIndex) === currentStepIndex && (
                       <p className="text-slate-500 mt-4 pt-4 border-t border-slate-800/50 animate-pulse">_ Processing execution logs...</p>
                    )}
                  </div>
               </div>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div 
            className="bg-red-950/30 border border-red-900/50 rounded-xl p-6 flex items-start gap-4 text-red-200 animate-in fade-in slide-in-from-bottom-2"
            role="alert"
          >
            <AlertCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-red-300">Execution Failed</h3>
              <p className="text-sm mt-1 text-red-200/80">{error}</p>
            </div>
          </div>
        )}

        {/* Success / Result State */}
        {result && !isLoading && (
          <div 
            ref={resultRef}
            tabIndex={-1}
            className="bg-slate-900 border border-slate-800 rounded-xl p-6 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 animate-in fade-in slide-in-from-bottom-4 duration-500 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-6 border-b border-slate-800 pb-4">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              <h3 className="text-xl font-semibold text-slate-100">Execution Complete</h3>
            </div>
            
            <div className="prose prose-invert max-w-none text-slate-300 bg-slate-950 rounded-lg p-5 border border-slate-800/50 overflow-x-auto shadow-inner">
              <pre className="text-sm font-mono whitespace-pre-wrap">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          </div>
        )}

        {/* Recent Tasks List */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-2">
            <h2 className="text-2xl font-semibold text-slate-100 flex items-center gap-2">
              <ListTodo className="w-6 h-6 text-slate-400" />
              Recent Tasks
            </h2>
            <button 
              onClick={fetchTasks}
              disabled={isTasksLoading}
              className="text-sm text-slate-400 hover:text-emerald-400 flex items-center gap-2 transition-colors focus:outline-none disabled:opacity-50"
            >
              {isTasksLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Refresh"}
            </button>
          </div>

          <div className="flex flex-col gap-4">
            {tasks.length === 0 && !isTasksLoading && (
              <div className="text-slate-500 text-center py-8 bg-slate-900/30 rounded-xl border border-slate-800 border-dashed">
                No tasks yet. Run the agent above to get started.
              </div>
            )}
            
            {tasks.map(task => {
              let parsedPlan: any = null;
              if (task.plan) {
                try {
                  parsedPlan = typeof task.plan === 'string' ? JSON.parse(task.plan) : task.plan;
                } catch(e) {}
              }

              return (
                <div key={task.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors shadow-lg">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <p className="font-medium text-slate-200 text-lg flex-1">
                      {task.user_prompt || <span className="italic text-slate-500">No prompt provided</span>}
                    </p>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider shrink-0 mt-1 border ${
                      task.status === 'complete' 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                        : task.status === 'failed'
                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }`}>
                      {task.status}
                    </span>
                  </div>
                  
                  {parsedPlan && parsedPlan.steps && (
                    <div className="mt-4 bg-slate-950 rounded-lg p-4 border border-slate-800/50">
                      <h4 className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-3 flex items-center gap-2">
                        <Terminal className="w-3.5 h-3.5" />
                        Execution Plan
                      </h4>
                      <ol className="space-y-2 text-sm text-slate-300 ml-4 list-decimal marker:text-slate-600">
                        {parsedPlan.steps.map((s: any, i: number) => (
                          <li key={i} className="pl-2">
                            <span className="text-emerald-400 font-mono mr-2">{s.tool}</span> 
                            <span className="text-slate-400">{s.description}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {task.summary && (
                    <div className="mt-4 bg-slate-950 rounded-lg p-4 border border-slate-800/50">
                      <h4 className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-2">Summary</h4>
                      <p className="text-sm text-slate-300">{task.summary}</p>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between mt-4 text-[10px] text-slate-600 font-mono">
                    <span>ID: {task.id}</span>
                    <span>{new Date(task.created_at).toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
