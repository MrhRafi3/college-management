import type { DevicePlatform } from '../../generated/prisma/client.js';

export const PUSH_PROVIDER = Symbol('PUSH_PROVIDER');

export interface PushPayload {
  token: string;
  platform: DevicePlatform;
  title: string;
  body: string;
  data: Record<string, string>;
}

export type PushSendResult =
  | {
      ok: true;
      messageId: string;
    }
  | {
      ok: false;
      permanent: boolean;
      errorCode: string;
      errorMessage: string;
    };

export interface PushProvider {
  isConfigured(): boolean;
  send(payload: PushPayload): Promise<PushSendResult>;
}
