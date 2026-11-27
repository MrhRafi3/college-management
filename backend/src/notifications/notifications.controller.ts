import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/auth.decorators.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  QueryNotificationsDto,
  RegisterDeviceDto,
  UnregisterDeviceByTokenDto,
  UpdateNotificationPreferencesDto,
} from './dto/notifications.dto.js';
import { NotificationsService } from './notifications.service.js';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ThrottlerGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(@CurrentUser() actor: AuthenticatedUser, @Query() query: QueryNotificationsDto) {
    return this.notificationsService.listNotifications(actor.id, query);
  }

  @Get('unread-count')
  unreadCount(@CurrentUser() actor: AuthenticatedUser) {
    return this.notificationsService.getUnreadCount(actor.id);
  }

  @Patch(':id/read')
  markRead(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.notificationsService.markRead(actor.id, id);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  markAllRead(@CurrentUser() actor: AuthenticatedUser) {
    return this.notificationsService.markAllRead(actor.id);
  }

  @Get('preferences')
  getPreferences(@CurrentUser() actor: AuthenticatedUser) {
    return this.notificationsService.getPreferences(actor.id);
  }

  @Put('preferences')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  updatePreferences(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: UpdateNotificationPreferencesDto,
  ) {
    return this.notificationsService.updatePreferences(actor.id, dto);
  }

  @Get('devices')
  listDevices(@CurrentUser() actor: AuthenticatedUser) {
    return this.notificationsService.listDevices(actor.id);
  }

  @Post('devices')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  registerDevice(@CurrentUser() actor: AuthenticatedUser, @Body() dto: RegisterDeviceDto) {
    return this.notificationsService.registerDevice(actor.id, dto);
  }

  @Post('devices/unregister')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  unregisterByToken(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: UnregisterDeviceByTokenDto,
  ) {
    return this.notificationsService.removeDeviceByToken(actor.id, dto.token);
  }

  @Delete('devices/:id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  removeDevice(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.notificationsService.removeDevice(actor.id, id);
  }
}
