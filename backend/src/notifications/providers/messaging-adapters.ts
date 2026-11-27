import { Injectable, Logger } from '@nestjs/common';

export const NOTIFICATION_EMAIL_ADAPTER = Symbol('NOTIFICATION_EMAIL_ADAPTER');
export const NOTIFICATION_SMS_ADAPTER = Symbol('NOTIFICATION_SMS_ADAPTER');

export interface OutboundEmailMessage {
  to: string;
  subject: string;
  body: string;
}

export interface OutboundSmsMessage {
  to: string;
  body: string;
}

export interface EmailDeliveryAdapter {
  isConfigured(): boolean;
  send(message: OutboundEmailMessage): Promise<void>;
}

export interface SmsDeliveryAdapter {
  isConfigured(): boolean;
  send(message: OutboundSmsMessage): Promise<void>;
}

function maskTarget(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 4) return '****';
  return `${trimmed.slice(0, 2)}***${trimmed.slice(-2)}`;
}

@Injectable()
export class DevConsoleEmailAdapter implements EmailDeliveryAdapter {
  private readonly logger = new Logger(DevConsoleEmailAdapter.name);

  isConfigured(): boolean {
    return (
      process.env.NODE_ENV !== 'production' && process.env.NOTIFICATION_EMAIL_DRIVER !== 'disabled'
    );
  }

  async send(message: OutboundEmailMessage): Promise<void> {
    if (!this.isConfigured()) {
      return;
    }
    this.logger.log(`[DEV-EMAIL] to=${maskTarget(message.to)} subject=${message.subject}`);
  }
}

@Injectable()
export class DevConsoleSmsAdapter implements SmsDeliveryAdapter {
  private readonly logger = new Logger(DevConsoleSmsAdapter.name);

  isConfigured(): boolean {
    return (
      process.env.NODE_ENV !== 'production' && process.env.NOTIFICATION_SMS_DRIVER === 'console'
    );
  }

  async send(message: OutboundSmsMessage): Promise<void> {
    if (!this.isConfigured()) {
      return;
    }
    this.logger.log(`[DEV-SMS] to=${maskTarget(message.to)} len=${message.body.length}`);
  }
}
