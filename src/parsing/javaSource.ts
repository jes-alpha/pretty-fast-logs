import { normalizeLevel } from './levels.ts';
import type { LogLevel } from './types.ts';

export interface JavaSource {
  message: string;
  /** Some layouts put the level after the thread; this is that level, if found. */
  level: LogLevel | null;
  fields: Record<string, string>;
}

// A dotted name ending in a class name, e.g. com.example.App or c.e.o.OrderService.
// The capital letter keeps "api.example.com - 200 OK" or "v1.2.3 - released" out.
const LOGGER = String.raw`(?:[A-Za-z_$][\w$]*\.)+[A-Z][\w$]*`;

// Spring Boot: "18420 --- [thread] logger : message", or "18420 --- [app] [thread] logger : message".
const SPRING_BOOT = /^(\d+)\s+---\s+(?:\[([^\]]*)\]\s+)?\[([^\]]*)\]\s+(\S+)\s+:\s?(.*)$/;

// Logback default: "[thread] LEVEL logger - message".
const LOGBACK = new RegExp(String.raw`^\[([^\]]+)\]\s+([A-Za-z]+)\s+(${LOGGER})\s+-\s(.*)$`);

// "[thread] logger - message".
const THREAD_LOGGER = new RegExp(String.raw`^\[([^\]]+)\]\s+(${LOGGER})\s+-\s(.*)$`);

// Log4j-style "logger - message", with a dotted logger name.
const LOGGER_ONLY = new RegExp(String.raw`^(${LOGGER})\s+-\s(.*)$`);

/**
 * Pulls the process id, thread and logger out of what follows the timestamp (and usually the
 * level) in Spring Boot, Logback and Log4j logs. Returns null when the text has none of these.
 */
export function extractJavaSource(text: string): JavaSource | null {
  const spring = SPRING_BOOT.exec(text);
  if (spring) {
    const [, pid = '', app, thread = '', logger = '', message = ''] = spring;
    const fields: Record<string, string> = { pid };
    if (app?.trim()) fields.app = app.trim();
    fields.thread = thread.trim();
    fields.logger = logger;
    return { message, level: null, fields };
  }

  const logback = LOGBACK.exec(text);
  const logbackLevel = logback ? normalizeLevel(logback[2]) : null;
  if (logback && logbackLevel) {
    const [, thread = '', , logger = '', message = ''] = logback;
    return { message, level: logbackLevel, fields: { thread: thread.trim(), logger } };
  }

  const threadLogger = THREAD_LOGGER.exec(text);
  if (threadLogger) {
    const [, thread = '', logger = '', message = ''] = threadLogger;
    return { message, level: null, fields: { thread: thread.trim(), logger } };
  }

  const loggerOnly = LOGGER_ONLY.exec(text);
  if (loggerOnly) {
    const [, logger = '', message = ''] = loggerOnly;
    return { message, level: null, fields: { logger } };
  }

  return null;
}
