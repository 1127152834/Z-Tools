import { runAllCronJobsManually } from '@/lib/cron-jobs';
import { NextResponse } from 'next/server';

/**
 * Manual trigger for all cron jobs - for testing and manual execution
 * No authentication required since this replaces the old external cron system
 */
export async function GET() {
  try {
    console.log('API: Manual cron jobs execution triggered');
    await runAllCronJobsManually();

    return NextResponse.json({
      success: true,
      message: 'All cron jobs executed successfully',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('API: Manual cron jobs execution failed:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
