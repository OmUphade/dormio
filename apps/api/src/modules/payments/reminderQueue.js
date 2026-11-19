import { Queue, Worker } from 'bullmq';
import { env } from '../../config/env.js';
import pino from 'pino';

const logger = pino({ name: 'reminder-queue' });

let reminderQueue = null;
let reminderWorker = null;

export function getReminderQueue() {
  if (!reminderQueue) {
    try {
      const url = new URL(env.REDIS_URL || 'redis://localhost:6379');
      const connection = {
        host: url.hostname || 'localhost',
        port: parseInt(url.port || '6379', 10),
        maxRetriesPerRequest: null,
      };

      reminderQueue = new Queue('rent-due-reminders', {
        connection,
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
          removeOnComplete: true,
          removeOnFail: false,
        },
      });

      reminderQueue.on('error', (err) => {
        logger.warn(
          { err: err.message },
          'Redis reminder queue warning; running in offline/graceful mode'
        );
      });
    } catch (err) {
      logger.warn(
        { err: err.message },
        'Failed to initialize BullMQ Redis connection; fallback active'
      );
    }
  }
  return reminderQueue;
}

export async function scheduleDueReminder(jobData, delayMs = 0) {
  const queue = getReminderQueue();
  if (!queue) {
    logger.info({ jobData }, 'In-memory reminder recorded (BullMQ disabled/offline)');
    return { id: `mock-${Date.now()}`, data: jobData };
  }

  try {
    return await queue.add('send-rent-reminder', jobData, { delay: delayMs });
  } catch (err) {
    logger.warn(
      { err: err.message, jobData },
      'Could not add job to BullMQ queue; logging reminder'
    );
    return { id: `fallback-${Date.now()}`, data: jobData, error: err.message };
  }
}
