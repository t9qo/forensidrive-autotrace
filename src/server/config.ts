import { z } from "zod";

const ServerEnvironment = z.object({
  DATABASE_URL: z.string().min(1),
  SESSION_PEPPER: z.string().min(32),
  EVIDENCE_STORAGE_ROOT: z.string().min(1).default(".forensidrive/evidence"),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(12),
  EVIDENCE_MAX_BYTES: z.coerce.number().int().positive().max(5 * 1024 * 1024 * 1024).default(512 * 1024 * 1024),
  WAZUH_BASE_URL: z.string().url().optional(),
  WAZUH_USERNAME: z.string().optional(),
  WAZUH_PASSWORD: z.string().optional(),
  ALLOWED_ORIGINS: z.string().optional(),
}).superRefine((env, ctx) => {
  const wazuhValues = [env.WAZUH_BASE_URL, env.WAZUH_USERNAME, env.WAZUH_PASSWORD];
  if (wazuhValues.some(Boolean) && !wazuhValues.every(Boolean)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Wazuh configuration must be complete" });
  }
});

export type ServerConfig = z.infer<typeof ServerEnvironment>;

let cached: ServerConfig | undefined;
export function getServerConfig(): ServerConfig {
  cached ??= ServerEnvironment.parse(process.env);
  return cached;
}

export function allowedOrigins(config?:Pick<ServerConfig,"ALLOWED_ORIGINS">):ReadonlySet<string>{
  return new Set((config?.ALLOWED_ORIGINS??process.env.ALLOWED_ORIGINS??"").split(",").map(value=>value.trim()).filter(Boolean));
}
