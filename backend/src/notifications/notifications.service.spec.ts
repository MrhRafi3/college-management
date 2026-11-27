import { describe, expect, it, vi } from 'vitest';
import {
  DevicePlatform,
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
} from '../generated/prisma/client.js';
import { NotificationsService, isValidDeepLinkRoute } from './notifications.service.js';
import type { PushProvider } from './providers/push-provider.interface.js';

function createMockPrisma() {
  return {
    deviceToken: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
    },
    notificationPreference: {
      findMany: vi.fn().mockResolvedValue([]),
      upsert: vi.fn(),
    },
    notification: {
      create: vi.fn().mockResolvedValue({ id: 'notif-1' }),
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    notificationDelivery: {
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      update: vi.fn().mockResolvedValue({}),
    },
    $transaction: vi.fn(async (ops: unknown) => {
      if (Array.isArray(ops)) return Promise.all(ops);
      return ops;
    }),
  };
}

describe('NotificationsService', () => {
  it('validates allowed deep-link routes strictly', () => {
    expect(isValidDeepLinkRoute('/student/notices')).toBe(true);
    expect(isValidDeepLinkRoute('/teacher/routine')).toBe(true);
    expect(isValidDeepLinkRoute(null)).toBe(true);
    expect(isValidDeepLinkRoute('https://evil.example.com')).toBe(false);
    expect(isValidDeepLinkRoute('/admin/secrets')).toBe(false);
    expect(isValidDeepLinkRoute('/student/../admin')).toBe(false);
  });

  it('masks raw device tokens in registerDevice response', async () => {
    const prisma = createMockPrisma();
    prisma.deviceToken.findUnique.mockResolvedValue(null);
    prisma.deviceToken.create.mockResolvedValue({
      id: 'dev-1',
      platform: DevicePlatform.ANDROID,
      deviceLabel: 'Pixel',
      token: 'fcm-super-secret-device-token-123456',
      isActive: true,
      lastSeenAtUtc: new Date(),
    });
    const pushProvider: PushProvider = {
      isConfigured: () => false,
      send: vi.fn(),
    };
    const service = new NotificationsService(prisma as never, pushProvider);

    const res = await service.registerDevice('user-1', {
      platform: DevicePlatform.ANDROID,
      token: 'fcm-super-secret-device-token-123456',
      deviceLabel: 'Pixel',
    });

    expect(res).not.toHaveProperty('token');
    expect(res.tokenPreview).toBe('fcm-su...3456');
  });

  it('respects disabled preferences and skips push delivery', async () => {
    const prisma = createMockPrisma();
    prisma.notificationPreference.findMany.mockResolvedValue([
      {
        userId: 'user-1',
        category: NotificationCategory.NOTICE,
        inAppEnabled: true,
        pushEnabled: false,
      },
    ]);
    prisma.deviceToken.findMany.mockResolvedValue([{ id: 'dev-1', userId: 'user-1' }]);
    const pushProvider: PushProvider = {
      isConfigured: () => true,
      send: vi.fn(),
    };
    const service = new NotificationsService(prisma as never, pushProvider);
    vi.spyOn(service, 'scheduleDeliveryProcessing').mockImplementation(() => undefined);

    const result = await service.dispatchToUsers({
      recipientUserIds: ['user-1', 'user-1'],
      category: NotificationCategory.NOTICE,
      type: 'NOTICE_PUBLISHED',
      title: 'Exam Notice',
      body: 'Midterm starts Monday',
      deepLinkRoute: '/student/notices',
    });

    expect(result.createdCount).toBe(1);
    expect(prisma.notification.create).toHaveBeenCalledTimes(1);
    const createArg = prisma.notification.create.mock.calls[0][0];
    expect(createArg.data.deliveries.create).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          channel: NotificationChannel.PUSH,
          status: NotificationDeliveryStatus.SKIPPED_PREFERENCE,
        }),
      ]),
    );
  });

  it('invalidates device token on permanent push failure and retries transient failures', async () => {
    const prisma = createMockPrisma();
    prisma.notificationDelivery.findMany.mockResolvedValue([
      {
        id: 'del-perm',
        attemptCount: 0,
        maxAttempts: 3,
        notification: {
          id: 'notif-1',
          category: NotificationCategory.NOTICE,
          title: 'Notice',
          body: 'Body',
          deepLinkRoute: '/student/notices',
        },
        deviceToken: {
          id: 'tok-perm',
          token: 'expired-token-123456',
          platform: DevicePlatform.ANDROID,
          isActive: true,
        },
      },
      {
        id: 'del-temp',
        attemptCount: 0,
        maxAttempts: 3,
        notification: {
          id: 'notif-2',
          category: NotificationCategory.NOTICE,
          title: 'Notice 2',
          body: 'Body 2',
          deepLinkRoute: '/student/notices',
        },
        deviceToken: {
          id: 'tok-temp',
          token: 'valid-token-123456',
          platform: DevicePlatform.IOS,
          isActive: true,
        },
      },
    ]);

    const pushProvider: PushProvider = {
      isConfigured: () => true,
      send: vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          permanent: true,
          errorCode: 'UNREGISTERED',
          errorMessage: 'Token unregistered',
        })
        .mockResolvedValueOnce({
          ok: false,
          permanent: false,
          errorCode: 'UNAVAILABLE',
          errorMessage: 'Temporary 503',
        }),
    };

    const service = new NotificationsService(prisma as never, pushProvider);
    const summary = await service.processPendingDeliveries(10);

    expect(summary).toEqual({ processed: 2, sent: 0, retried: 1, failed: 1 });
    expect(prisma.deviceToken.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'tok-perm' },
        data: expect.objectContaining({ isActive: false }),
      }),
    );
    expect(prisma.notificationDelivery.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'del-temp' },
        data: expect.objectContaining({
          status: NotificationDeliveryStatus.PENDING,
        }),
      }),
    );
  });
});
