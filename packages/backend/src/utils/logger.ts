type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel = (process.env.LOG_LEVEL || 'info') as LogLevel;

function log(level: LogLevel, module: string, message: string, meta?: unknown) {
  if (LEVELS[level] < LEVELS[currentLevel]) return;
  const ts = new Date().toISOString();
  const base = `[${ts}] ${level.toUpperCase()} [${module}] ${message}`;
  if (meta !== undefined) {
    console.log(base, JSON.stringify(meta, null, 2));
  } else {
    console.log(base);
  }
}

export function createLogger(module: string) {
  return {
    debug: (msg: string, meta?: unknown) => log('debug', module, msg, meta),
    info: (msg: string, meta?: unknown) => log('info', module, msg, meta),
    warn: (msg: string, meta?: unknown) => log('warn', module, msg, meta),
    error: (msg: string, meta?: unknown) => log('error', module, msg, meta),
  };
}
