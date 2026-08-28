const forbiddenKey = /password|passphrase|secret|token|authorization|cookie|api[_-]?key|credential/i;

export function sanitizeAuditMetadata(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[TRUNCATED]";
  if (value == null || typeof value === "boolean" || typeof value === "number") return value;
  if (typeof value === "string") return value.length > 500 ? `${value.slice(0,500)}…` : value;
  if (Array.isArray(value)) return value.slice(0,50).map((item)=>sanitizeAuditMetadata(item,depth+1));
  if (typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string,unknown>).filter(([key])=>!forbiddenKey.test(key)).slice(0,50).map(([key,item])=>[key,sanitizeAuditMetadata(item,depth+1)]));
  }
  return String(value);
}

