import { NextResponse } from 'next/server';
import { createServerApiClient } from '@/lib/api-client';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const client = createServerApiClient();
    const { data, response } = await client.GET('/api/v1/health');

    if (!response.ok || !data) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'BACKEND_UNAVAILABLE',
            message: 'Backend API is unreachable',
          },
        },
        { status: 503 },
      );
    }

    // Pass through NestJS single { success, data, message? } envelope untouched.
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'BACKEND_UNAVAILABLE',
          message: 'Backend API is unreachable',
        },
      },
      { status: 503 },
    );
  }
}
