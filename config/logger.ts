import fs from 'node:fs';
import path from 'node:path';
import pino from 'pino';
import { multistream } from 'pino';
import { env } from './env';

const streamsList: Array<{ level: pino.Level | string; stream: pino.DestinationStream | NodeJS.WritableStream }> = [];

// Always include stdout stream
streamsList.push({
  level: env.LOG_LEVEL,
  stream:
    env.NODE_ENV === 'development'
      ? pino.transport({
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
          },
        })
      : process.stdout,
});

// Conditionally append file streams
if (env.LOG_TO_FILE) {
  const logsDir = path.resolve(process.cwd(), 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  streamsList.push(
    {
      level: 'trace',
      stream: pino.destination({
        dest: path.join(logsDir, 'combined.log'),
        mkdir: true,
        sync: false,
      }),
    },
    {
      level: 'error',
      stream: pino.destination({
        dest: path.join(logsDir, 'error.log'),
        mkdir: true,
        sync: false,
      }),
    },
  );
}

const streams = multistream(streamsList);

export const logger = pino(
  {
    level: env.LOG_LEVEL,
    timestamp: pino.stdTimeFunctions.isoTime,
    base: {
      service: env.APP_NAME,
      environment: env.NODE_ENV,
    },
  },
  streams,
);
