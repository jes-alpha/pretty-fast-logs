/** Fields that say where a line came from; shown as chips rather than key=value pairs. */
export const SOURCE_FIELD_KEYS = ['app', 'host', 'thread', 'pid', 'logger'] as const;

/** Shortens long names as Logback does: com.example.shop.checkout.Controller → c.e.s.c.Controller. */
export function abbreviateLogger(logger: string): string {
  const parts = logger.split('.');
  if (parts.length <= 2 || logger.length <= 40) return logger;
  return parts.map((part, i) => (i < parts.length - 1 ? part.charAt(0) : part)).join('.');
}
