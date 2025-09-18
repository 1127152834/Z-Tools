import { initializeCronJobs } from '@/lib/cron-jobs';

// Next.js instrumentation hook - runs once when the server starts
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // Only run on the server side
    console.log('🚀 Starting application instrumentation...');

    // Initialize internal cron jobs
    initializeCronJobs();

    console.log('✅ Application instrumentation completed');
  }
}
