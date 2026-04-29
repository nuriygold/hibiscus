import { ConvexError } from "convex/values";

function __sanitize(value: any): any {
  if (value === undefined) return null;
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(__sanitize);
  const out: Record<string, any> = {};
  for (const k of Object.keys(value)) {
    out[k] = __sanitize(value[k]);
  }
  return out;
}

export async function __vfTrack(
  tracking: Record<string, { input?: any; output?: any; error?: string }>,
  nodeId: string,
  nodeLabel: string,
  input: any,
  fn: () => Promise<any>,
  continueOnError?: boolean
): Promise<any> {
  if (continueOnError && input === null) {
    tracking[nodeId] = { input: __sanitize(input), output: null };
    return null;
  }
  const inputStr = JSON.stringify(input ?? null) ?? "null";
  try {
    const result = await fn();
    const outputStr = JSON.stringify(result ?? null) ?? "null";
    tracking[nodeId] = { input: __sanitize(input), output: __sanitize(result) };
    return result;
  } catch (error: any) {
    const errorStr = error instanceof ConvexError
      ? (typeof error.data === "string" ? error.data : error.data?.message || String(error))
      : (error instanceof Error ? error.message : String(error));
    tracking[nodeId] = { input: __sanitize(input), error: errorStr };
    if (continueOnError) {
      return null;
    }
    throw new ConvexError({
      message: errorStr,
      nodeId,
      nodeLabel,
      ...(error instanceof ConvexError && typeof error.data === "object" ? error.data : {}),
    });
  }
}

export function __vfTrackSync(
  tracking: Record<string, { input?: any; output?: any; error?: string }>,
  nodeId: string,
  nodeLabel: string,
  input: any,
  output: any
): void {
  const inputStr = JSON.stringify(input ?? null) ?? "null";
  const outputStr = JSON.stringify(output ?? null) ?? "null";
  tracking[nodeId] = { input: __sanitize(input), output: __sanitize(output) };
}

export function createTracking(): Record<string, { input?: any; output?: any; error?: string }> {
  return {};
}