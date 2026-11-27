import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import {
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryStatus,
  Prisma,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  QueryNotificationsDto,
  RegisterDeviceDto,
  UpdateNotificationPreferencesDto,
} from './dto/notifications.dto.js';
import { PUSH_PROVIDER, type PushProvider } from './providers/push-provider.interface.js';

const ALL_CATEGORIES = Object.values(NotificationCategory);
const ALLOWED_DEEP_LINK_PREFIXES = ['/student', '/teacher'] as const;
const RETRY_BACKOFF_SECONDS = [30, 120, 600] as const;

export interface DispatchNotificationInput {
  recipientUserIds: string[];
  category: NotificationCategory;
  type: string;
  title: string;
  body: string;
  deepLinkRoute?: string | null;
  metadata?: Record<string, unknown>;
  idempotencyKeyPrefix?: string;
}

export function isValidDeepLinkRoute(route?: string | null): boolean {
  if (!route) return true;
  if (!route.startsWith('/')) return false;
  if (route.includes('://') || route.includes('..')) return false;
  return ALLOWED_DEEP_LINK_PREFIXES.some(
    (prefix) => route === prefix || route.startsWith(`${prefix}/`),
  );
}

function maskToken(token: string): string {
  const trimmed = token.trim();
  if (trimmed.length <= 12) return '****';
  return `${trimmed.slice(0, 6)}...${trimmed.slice(-4)}`;
}

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private processingScheduled = false;
  private isProcessing = false;
  private retryTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PUSH_PROVIDER) private readonly pushProvider: PushProvider,
  ) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV !== 'test') {
      this.startRetryWorker();
    }
  }

  onModuleDestroy(): void {
    this.stopRetryWorker();
  }

  startRetryWorker(intervalMs = 30_000): void {
    if (this.retryTimer) return;
    this.retryTimer = setInterval(() => {
      void this.runDeliverySweep().catch((err) => {
        this.logger.warn(
          `Scheduled notification retry sweep failed: ${err instanceof Error ? err.message : 'unknown'}`,
        );
      });
    }, intervalMs);
    this.retryTimer.unref();
  }

  stopRetryWorker(): void {
    if (this.retryTimer) {
      clearInterval(this.retryTimer);
      this.retryTimer = null;
    }
  }

  async runDeliverySweep(batchSize = 50): Promise<{
    processed: number;
    sent: number;
    retried: number;
    failed: number;
  }> {
    if (this.isProcessing) {
      return { processed: 0, sent: 0, retried: 0, failed: 0 };
    }
    this.isProcessing = true;
    try {
      return await this.processPendingDeliveries(batchSize);
    } finally {
      this.isProcessing = false;
    }
  }

  async registerDevice(userId: string, dto: RegisterDeviceDto) {
    const token = dto.token.trim();
    const label = dto.deviceLabel?.trim() || null;
    const now = new Date();

    const existing = await this.prisma.deviceToken.findUnique({
      where: { token },
      select: { id: true },
    });

    const record = existing
      ? await this.prisma.deviceToken.update({
          where: { id: existing.id },
          data: {
            userId,
            platform: dto.platform,
            deviceLabel: label,
            isActive: true,
            invalidatedAtUtc: null,
            lastSeenAtUtc: now,
          },
        })
      : await this.prisma.deviceToken.create({
          data: {
            userId,
            platform: dto.platform,
            token,
            deviceLabel: label,
            isActive: true,
            lastSeenAtUtc: now,
          },
        });

    return {
      id: record.id,
      platform: record.platform,
      deviceLabel: record.deviceLabel,
      tokenPreview: maskToken(record.token),
      isActive: record.isActive,
      lastSeenAtUtc: record.lastSeenAtUtc,
    };
  }

  async listDevices(userId: string) {
    const devices = await this.prisma.deviceToken.findMany({
      where: { userId, isActive: true },
      orderBy: { lastSeenAtUtc: 'desc' },
    });

    return devices.map((device) => ({
      id: device.id,
      platform: device.platform,
      deviceLabel: device.deviceLabel,
      tokenPreview: maskToken(device.token),
      isActive: device.isActive,
      lastSeenAtUtc: device.lastSeenAtUtc,
    }));
  }

  async removeDevice(userId: string, deviceId: string) {
    const existing = await this.prisma.deviceToken.findFirst({
      where: { id: deviceId, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Registered device not found');
    }

    await this.prisma.deviceToken.delete({ where: { id: existing.id } });
    return { deleted: true };
  }

  async removeDeviceByToken(userId: string, rawToken: string) {
    const token = rawToken.trim();
    const result = await this.prisma.deviceToken.deleteMany({
      where: { userId, token },
    });
    return { deleted: result.count > 0 };
  }

  async listNotifications(userId: string, query: QueryNotificationsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = {
      recipientUserId: userId,
      ...(query.unreadOnly ? { readAtUtc: null } : {}),
      ...(query.category ? { category: query.category } : {}),
    };

    const [items, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          category: true,
          type: true,
          title: true,
          body: true,
          deepLinkRoute: true,
          metadata: true,
          readAtUtc: true,
          createdAt: true,
        },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({
        where: { recipientUserId: userId, readAtUtc: null },
      }),
    ]);

    return {
      items,
      unreadCount,
      total,
      page,
      limit,
    };
  }

  async getUnreadCount(userId: string) {
    const unreadCount = await this.prisma.notification.count({
      where: { recipientUserId: userId, readAtUtc: null },
    });
    return { unreadCount };
  }

  async markRead(userId: string, notificationId: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, recipientUserId: userId },
      select: { id: true, readAtUtc: true },
    });

    if (!existing) {
      throw new NotFoundException('Notification not found');
    }

    const updated = await this.prisma.notification.update({
      where: { id: existing.id },
      data: {
        readAtUtc: existing.readAtUtc ?? new Date(),
      },
      select: {
        id: true,
        readAtUtc: true,
      },
    });

    return updated;
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { recipientUserId: userId, readAtUtc: null },
      data: { readAtUtc: new Date() },
    });
    return { updatedCount: result.count };
  }

  async getPreferences(userId: string) {
    const rows = await this.prisma.notificationPreference.findMany({
      where: { userId },
    });
    const byCategory = new Map(rows.map((r) => [r.category, r]));

    return ALL_CATEGORIES.map((category) => {
      const existing = byCategory.get(category);
      return {
        category,
        inAppEnabled: existing?.inAppEnabled ?? true,
        pushEnabled: existing?.pushEnabled ?? true,
        emailEnabled: existing?.emailEnabled ?? false,
        smsEnabled: existing?.smsEnabled ?? false,
      };
    });
  }

  async updatePreferences(userId: string, dto: UpdateNotificationPreferencesDto) {
    await this.prisma.$transaction(
      dto.preferences.map((item) =>
        this.prisma.notificationPreference.upsert({
          where: {
            userId_category: {
              userId,
              category: item.category,
            },
          },
          create: {
            userId,
            category: item.category,
            inAppEnabled: item.inAppEnabled,
            pushEnabled: item.pushEnabled,
            emailEnabled: item.emailEnabled ?? false,
            smsEnabled: item.smsEnabled ?? false,
          },
          update: {
            inAppEnabled: item.inAppEnabled,
            pushEnabled: item.pushEnabled,
            ...(item.emailEnabled !== undefined ? { emailEnabled: item.emailEnabled } : {}),
            ...(item.smsEnabled !== undefined ? { smsEnabled: item.smsEnabled } : {}),
          },
        }),
      ),
    );

    return this.getPreferences(userId);
  }

  /**
   * Persist notifications & enqueue push deliveries without throwing on provider failure.
   */
  async dispatchToUsers(input: DispatchNotificationInput): Promise<{ createdCount: number }> {
    const uniqueRecipients = Array.from(new Set(input.recipientUserIds)).filter(Boolean);
    if (uniqueRecipients.length === 0) {
      return { createdCount: 0 };
    }

    if (!isValidDeepLinkRoute(input.deepLinkRoute)) {
      throw new BadRequestException('Invalid notification deep-link route');
    }

    const title = input.title.trim().slice(0, 180);
    const body = input.body.trim().slice(0, 500);
    const deepLinkRoute = input.deepLinkRoute ?? null;
    const idempotencyKey = input.idempotencyKeyPrefix
      ? input.idempotencyKeyPrefix.slice(0, 160)
      : null;

    const [prefs, activeTokens] = await Promise.all([
      this.prisma.notificationPreference.findMany({
        where: {
          userId: { in: uniqueRecipients },
          category: input.category,
        },
      }),
      this.prisma.deviceToken.findMany({
        where: {
          userId: { in: uniqueRecipients },
          isActive: true,
        },
        select: { id: true, userId: true },
      }),
    ]);

    const prefByUser = new Map(prefs.map((p) => [p.userId, p]));
    const tokensByUser = new Map<string, string[]>();
    for (const token of activeTokens) {
      const list = tokensByUser.get(token.userId) ?? [];
      list.push(token.id);
      tokensByUser.set(token.userId, list);
    }

    let createdCount = 0;
    const now = new Date();

    for (const recipientUserId of uniqueRecipients) {
      const pref = prefByUser.get(recipientUserId);
      const inAppEnabled = pref?.inAppEnabled ?? true;
      const pushEnabled = pref?.pushEnabled ?? true;
      const userDeviceIds = tokensByUser.get(recipientUserId) ?? [];

      // Skip entirely if both in-app and push are disabled.
      if (!inAppEnabled && !pushEnabled) {
        continue;
      }

      const deliveries: Prisma.NotificationDeliveryCreateWithoutNotificationInput[] = [];
      if (inAppEnabled) {
        deliveries.push({
          channel: NotificationChannel.IN_APP,
          status: NotificationDeliveryStatus.SENT,
          attemptCount: 1,
          maxAttempts: 1,
          sentAtUtc: now,
        });
      }

      if (!pushEnabled) {
        deliveries.push({
          channel: NotificationChannel.PUSH,
          status: NotificationDeliveryStatus.SKIPPED_PREFERENCE,
          attemptCount: 0,
          maxAttempts: 1,
        });
      } else if (userDeviceIds.length === 0) {
        deliveries.push({
          channel: NotificationChannel.PUSH,
          status: NotificationDeliveryStatus.SKIPPED_NO_DEVICE,
          attemptCount: 0,
          maxAttempts: 1,
        });
      } else {
        for (const deviceTokenId of userDeviceIds) {
          deliveries.push({
            channel: NotificationChannel.PUSH,
            deviceToken: { connect: { id: deviceTokenId } },
            status: NotificationDeliveryStatus.PENDING,
            attemptCount: 0,
            maxAttempts: 3,
            nextAttemptAtUtc: now,
          });
        }
      }

      try {
        await this.prisma.notification.create({
          data: {
            recipientUserId,
            category: input.category,
            type: input.type,
            title,
            body,
            deepLinkRoute,
            ...(input.metadata ? { metadata: input.metadata as Prisma.InputJsonValue } : {}),
            idempotencyKey,
            deliveries: { create: deliveries },
          },
        });
        createdCount += 1;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          // Idempotent duplicate event for this recipient — safely ignored.
          continue;
        }
        throw error;
      }
    }

    if (createdCount > 0) {
      this.scheduleDeliveryProcessing();
    }

    return { createdCount };
  }

  /**
   * Non-blocking trigger for asynchronous push delivery.
   */
  scheduleDeliveryProcessing(): void {
    if (this.processingScheduled) return;
    this.processingScheduled = true;
    setImmediate(() => {
      this.processingScheduled = false;
      void this.runDeliverySweep().catch((err) => {
        this.logger.warn(
          `Async notification delivery sweep failed: ${err instanceof Error ? err.message : 'unknown'}`,
        );
      });
    });
  }

  /**
   * Process due pending PUSH deliveries with atomic claim and bounded exponential backoff.
   */
  async processPendingDeliveries(batchSize = 50): Promise<{
    processed: number;
    sent: number;
    retried: number;
    failed: number;
  }> {
    const now = new Date();
    const dueDeliveries = await this.prisma.notificationDelivery.findMany({
      where: {
        channel: NotificationChannel.PUSH,
        status: NotificationDeliveryStatus.PENDING,
        OR: [{ nextAttemptAtUtc: null }, { nextAttemptAtUtc: { lte: now } }],
      },
      orderBy: { createdAt: 'asc' },
      take: batchSize,
      include: {
        notification: {
          select: {
            id: true,
            category: true,
            title: true,
            body: true,
            deepLinkRoute: true,
          },
        },
        deviceToken: {
          select: {
            id: true,
            token: true,
            platform: true,
            isActive: true,
          },
        },
      },
    });

    let processed = 0;
    let sent = 0;
    let retried = 0;
    let failed = 0;

    for (const delivery of dueDeliveries) {
      const claim = await this.prisma.notificationDelivery.updateMany({
        where: {
          id: delivery.id,
          status: NotificationDeliveryStatus.PENDING,
        },
        data: {
          status: NotificationDeliveryStatus.PROCESSING,
          attemptCount: { increment: 1 },
        },
      });

      if (claim.count === 0) {
        continue;
      }

      processed += 1;
      const nextAttemptNumber = delivery.attemptCount + 1;

      if (!delivery.deviceToken || !delivery.deviceToken.isActive) {
        await this.prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: NotificationDeliveryStatus.SKIPPED_NO_DEVICE,
            lastError: 'Device token inactive or removed',
          },
        });
        failed += 1;
        continue;
      }

      // Push payload keeps private academic details minimal; details are fetched via authenticated API.
      const result = await this.pushProvider.send({
        token: delivery.deviceToken.token,
        platform: delivery.deviceToken.platform,
        title: delivery.notification.title,
        body: delivery.notification.body,
        data: {
          notificationId: delivery.notification.id,
          category: delivery.notification.category,
          ...(delivery.notification.deepLinkRoute
            ? { deepLinkRoute: delivery.notification.deepLinkRoute }
            : {}),
        },
      });

      if (result.ok) {
        await this.prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: NotificationDeliveryStatus.SENT,
            providerMessageId: result.messageId,
            sentAtUtc: new Date(),
            lastError: null,
          },
        });
        sent += 1;
        continue;
      }

      if (result.permanent) {
        await this.prisma.$transaction([
          this.prisma.notificationDelivery.update({
            where: { id: delivery.id },
            data: {
              status: NotificationDeliveryStatus.PERMANENT_FAILURE,
              lastError: `${result.errorCode}: ${result.errorMessage}`.slice(0, 500),
            },
          }),
          this.prisma.deviceToken.update({
            where: { id: delivery.deviceToken.id },
            data: {
              isActive: false,
              invalidatedAtUtc: new Date(),
            },
          }),
        ]);
        failed += 1;
        continue;
      }

      if (nextAttemptNumber >= delivery.maxAttempts) {
        await this.prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: NotificationDeliveryStatus.FAILED,
            lastError: `${result.errorCode}: ${result.errorMessage}`.slice(0, 500),
          },
        });
        failed += 1;
      } else {
        const delaySeconds =
          RETRY_BACKOFF_SECONDS[Math.min(nextAttemptNumber - 1, RETRY_BACKOFF_SECONDS.length - 1)];
        const nextAttemptAtUtc = new Date(Date.now() + delaySeconds * 1000);
        await this.prisma.notificationDelivery.update({
          where: { id: delivery.id },
          data: {
            status: NotificationDeliveryStatus.PENDING,
            nextAttemptAtUtc,
            lastError: `${result.errorCode}: ${result.errorMessage}`.slice(0, 500),
          },
        });
        retried += 1;
      }
    }

    return { processed, sent, retried, failed };
  }
}
