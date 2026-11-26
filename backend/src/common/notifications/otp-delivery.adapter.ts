import { Injectable, Logger } from '@nestjs/common';

export const OTP_EMAIL_ADAPTER = Symbol('OTP_EMAIL_ADAPTER');
export const OTP_SMS_ADAPTER = Symbol('OTP_SMS_ADAPTER');

export type OtpChannel = 'email' | 'sms';

export interface OtpMessage {
  recipient: string;
  channel: OtpChannel;
  purpose: string;
  code: string;
  expiresInMinutes: number;
}

export interface OtpDeliveryAdapter {
  sendOtp(message: OtpMessage): Promise<void>;
}

function maskRecipient(recipient: string): string {
  const trimmed = recipient.trim();
  if (trimmed.length <= 4) {
    return '****';
  }
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-2)}`;
}

@Injectable()
export class DevConsoleOtpAdapter implements OtpDeliveryAdapter {
  private readonly logger = new Logger(DevConsoleOtpAdapter.name);

  async sendOtp(message: OtpMessage): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DevConsoleOtpAdapter cannot be used in production');
    }
    if (message.channel === 'sms' && process.env.OTP_SMS_DRIVER === 'disabled') {
      return;
    }
    // Never log raw OTP codes or sensitive contact values even in development.
    this.logger.log(
      `[DEV-OTP] channel=${message.channel} purpose=${message.purpose} target=${maskRecipient(message.recipient)} ttlMin=${message.expiresInMinutes}`,
    );
  }
}
