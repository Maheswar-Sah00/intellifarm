import { NextRequest, NextResponse } from 'next/server';
import { generateAndSendScheduledAlerts } from '@/backend/services/alert-generator';

/**
 * Scheduled Alert Generation Endpoint
 * 
 * This endpoint generates one alert per farm for every account and sends it via SMS.
 * Should be called every 5 minutes by a cron job or scheduler.
 * 
 * GET /api/alerts/scheduled - Generate and send scheduled alerts
 * 
 * Optional query parameters:
 * - secret: Secret key to protect the endpoint (set via ALERT_CRON_SECRET env var)
 */
export async function GET(request: NextRequest) {
  try {
    // Optional: Protect the endpoint with a secret key
    const { searchParams } = new URL(request.url);
    const providedSecret = searchParams.get('secret');
    const expectedSecret = process.env.ALERT_CRON_SECRET;

    if (expectedSecret && providedSecret !== expectedSecret) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid secret key' },
        { status: 401 }
      );
    }

    console.log('[Scheduled Alerts API] Starting scheduled alert generation...');
    const startTime = Date.now();

    try {
      const result = await generateAndSendScheduledAlerts();
      const duration = Date.now() - startTime;

      console.log(`[Scheduled Alerts API] Completed in ${duration}ms:`, {
        totalFarms: result.totalFarms,
        alertsGenerated: result.alertsGenerated,
        smsSent: result.smsSent,
        errors: result.errors,
      });

      return NextResponse.json({
        success: true,
        timestamp: new Date().toISOString(),
        duration: `${duration}ms`,
        ...result,
      });
    } catch (dbError: any) {
      // If database doesn't exist, return empty results
      if (dbError?.code === '3D000' || dbError?.code === '42P01' || dbError?.message?.includes('does not exist')) {
        console.warn('[Scheduled Alerts API] Database not available');
        return NextResponse.json({
          success: true,
          timestamp: new Date().toISOString(),
          message: 'Database not available',
          totalFarms: 0,
          alertsGenerated: 0,
          smsSent: 0,
          errors: 0,
          results: [],
        });
      }
      throw dbError;
    }
  } catch (error: any) {
    console.error('[Scheduled Alerts API] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to generate scheduled alerts',
        details: error.message,
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

/**
 * POST endpoint for manual triggering (same functionality as GET)
 */
export async function POST(request: NextRequest) {
  return GET(request);
}
