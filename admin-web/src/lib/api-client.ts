import createClient from 'openapi-fetch';
import type { paths } from '@/types/api';
import { getServerEnv } from './env';

export function getBackendOrigin(baseUrlOverride?: string): string {
  const apiBaseUrl = (baseUrlOverride ?? getServerEnv().API_BASE_URL).replace(/\/+$/, '');
  return apiBaseUrl.replace(/\/api\/v1$/, '');
}

export function createServerApiClient(baseUrlOverride?: string) {
  return createClient<paths>({
    baseUrl: getBackendOrigin(baseUrlOverride),
  });
}

export interface BffHealthPayload {
  status: 'ok';
  database: 'up';
  timestampUtc: string;
  storageDriver: 'local' | 's3';
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type BffHealthResponse = ApiSuccessEnvelope<BffHealthPayload> | ApiErrorEnvelope;

export async function fetchBffHealth(): Promise<BffHealthResponse> {
  const response = await fetch('/api/health', {
    method: 'GET',
    cache: 'no-store',
  });
  return (await response.json()) as BffHealthResponse;
}
