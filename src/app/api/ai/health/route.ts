import { NextResponse } from 'next/server';
import { callGemini, detectGeminiKey, listAvailableFlashModels } from '@/lib/ai';

export const maxDuration = 30;

/**
 * Lightweight diagnostic endpoint (never exposes secrets) to verify Gemini AI connectivity on Vercel.
 */
export async function GET() {
  const { apiKey, envVarName } = detectGeminiKey();
  if (!apiKey) {
    return NextResponse.json({
      configured: false,
      apiVersion: 'v1beta',
      envVarName: null,
      ok: false,
      error: 'No GEMINI_API_KEY (or GOOGLE_API_KEY / API_KEY) found in server environment.',
    });
  }

  const [res, availableModels] = await Promise.all([
    callGemini('Reply with just the single word: OK'),
    listAvailableFlashModels(),
  ]);

  return NextResponse.json({
    configured: true,
    apiVersion: 'v1beta',
    envVarName,
    ok: Boolean(res.text),
    model: res.modelUsed || null,
    availableModels,
    error: res.text ? null : res.error || 'Unknown error',
    attempts: res.text ? undefined : res.attempts,
  });
}
