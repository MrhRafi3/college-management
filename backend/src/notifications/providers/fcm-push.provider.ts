import { createSign } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import type { PushPayload, PushProvider, PushSendResult } from './push-provider.interface.js';

interface CachedAccessToken {
  token: string;
  expiresAtMs: number;
}

const PERMANENT_FCM_ERROR_CODES = new Set([
  'UNREGISTERED',
  'INVALID_ARGUMENT',
  'SENDER_ID_MISMATCH',
]);

/**
 * Firebase Cloud Messaging HTTP v1 provider with APNs payload support.
 * Safely operates in disabled mode when FCM credentials are not configured.
 */
@Injectable()
export class FcmPushProvider implements PushProvider {
  private readonly logger = new Logger(FcmPushProvider.name);
  private readonly projectId = process.env.FCM_PROJECT_ID?.trim() ?? '';
  private readonly clientEmail = process.env.FCM_CLIENT_EMAIL?.trim() ?? '';
  private readonly privateKey = (process.env.FCM_PRIVATE_KEY ?? '').replace(/\\n/g, '\n').trim();
  private warnedDisabled = false;
  private cachedToken: CachedAccessToken | null = null;

  isConfigured(): boolean {
    return (
      this.projectId.length > 0 &&
      this.clientEmail.length > 0 &&
      this.privateKey.includes('BEGIN PRIVATE KEY')
    );
  }

  async send(payload: PushPayload): Promise<PushSendResult> {
    if (!this.isConfigured()) {
      if (!this.warnedDisabled) {
        this.warnedDisabled = true;
        this.logger.warn(
          'FCM credentials not configured; push delivery is running in disabled mode.',
        );
      }
      return {
        ok: false,
        permanent: false,
        errorCode: 'FCM_NOT_CONFIGURED',
        errorMessage: 'FCM credentials are not configured',
      };
    }

    try {
      const accessToken = await this.getAccessToken();
      const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(this.projectId)}/messages:send`;

      const message: Record<string, unknown> = {
        token: payload.token,
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data: payload.data,
        android: {
          priority: 'HIGH',
          notification: {
            channel_id: 'saic_campus_default',
          },
        },
        apns: {
          headers: {
            'apns-priority': '10',
          },
          payload: {
            aps: {
              alert: {
                title: payload.title,
                body: payload.body,
              },
              sound: 'default',
            },
          },
        },
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message }),
      });

      const body = (await response.json().catch(() => ({}))) as {
        name?: string;
        error?: {
          status?: string;
          message?: string;
          details?: Array<{ errorCode?: string }>;
        };
      };

      if (response.ok && body.name) {
        return { ok: true, messageId: body.name };
      }

      const fcmDetailCode =
        body.error?.details?.find((d) => typeof d.errorCode === 'string')?.errorCode ??
        body.error?.status ??
        `HTTP_${response.status}`;

      const permanent = PERMANENT_FCM_ERROR_CODES.has(fcmDetailCode) || response.status === 404;

      return {
        ok: false,
        permanent,
        errorCode: fcmDetailCode,
        errorMessage: body.error?.message ?? `FCM request failed with status ${response.status}`,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown FCM transport error';
      return {
        ok: false,
        permanent: false,
        errorCode: 'FCM_TRANSPORT_ERROR',
        errorMessage: message.slice(0, 480),
      };
    }
  }

  private async getAccessToken(): Promise<string> {
    const nowMs = Date.now();
    if (this.cachedToken && this.cachedToken.expiresAtMs - 60_000 > nowMs) {
      return this.cachedToken.token;
    }

    const nowSec = Math.floor(nowMs / 1000);
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
    const claims = Buffer.from(
      JSON.stringify({
        iss: this.clientEmail,
        scope: 'https://www.googleapis.com/auth/firebase.messaging',
        aud: 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      }),
    ).toString('base64url');

    const unsignedJwt = `${header}.${claims}`;
    const signer = createSign('RSA-SHA256');
    signer.update(unsignedJwt);
    const signature = signer.sign(this.privateKey).toString('base64url');
    const assertion = `${unsignedJwt}.${signature}`;

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error(`Google OAuth2 token exchange failed with status ${tokenResponse.status}`);
    }

    const tokenBody = (await tokenResponse.json()) as {
      access_token: string;
      expires_in?: number;
    };
    const ttlMs = (tokenBody.expires_in ?? 3600) * 1000;
    this.cachedToken = {
      token: tokenBody.access_token,
      expiresAtMs: nowMs + ttlMs,
    };
    return this.cachedToken.token;
  }
}
