import { z } from "zod";

/** 只兼容读取旧工作区中的配置，不执行回调。 */
export const postTurnHookSchema = z.object({
  url: z.string().url(),
  /** How long one call may take before it is given up; five seconds when absent. */
  timeoutMs: z.number().int().min(100).max(60_000).optional(),
}).strict();
