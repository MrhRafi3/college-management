import { Global, Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { FcmPushProvider } from './providers/fcm-push.provider.js';
import {
  DevConsoleEmailAdapter,
  DevConsoleSmsAdapter,
  NOTIFICATION_EMAIL_ADAPTER,
  NOTIFICATION_SMS_ADAPTER,
} from './providers/messaging-adapters.js';
import { PUSH_PROVIDER } from './providers/push-provider.interface.js';

@Global()
@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    {
      provide: PUSH_PROVIDER,
      useClass: FcmPushProvider,
    },
    {
      provide: NOTIFICATION_EMAIL_ADAPTER,
      useClass: DevConsoleEmailAdapter,
    },
    {
      provide: NOTIFICATION_SMS_ADAPTER,
      useClass: DevConsoleSmsAdapter,
    },
  ],
  exports: [
    NotificationsService,
    PUSH_PROVIDER,
    NOTIFICATION_EMAIL_ADAPTER,
    NOTIFICATION_SMS_ADAPTER,
  ],
})
export class NotificationsModule {}
