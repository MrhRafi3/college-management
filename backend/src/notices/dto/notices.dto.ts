import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { NoticeAudienceType, NoticePriority, NoticeStatus } from '../../generated/prisma/client.js';

export class CreateNoticeDto {
  @ApiProperty({ type: String, maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  body!: string;

  @ApiPropertyOptional({
    enum: NoticePriority,
    enumName: 'NoticePriority',
    default: NoticePriority.NORMAL,
  })
  @IsOptional()
  @IsEnum(NoticePriority)
  priority?: NoticePriority = NoticePriority.NORMAL;

  @ApiPropertyOptional({
    enum: NoticeAudienceType,
    enumName: 'NoticeAudienceType',
    default: NoticeAudienceType.INSTITUTION,
  })
  @IsOptional()
  @IsEnum(NoticeAudienceType)
  audienceType?: NoticeAudienceType = NoticeAudienceType.INSTITUTION;

  @ApiPropertyOptional({ type: String, enum: ['STUDENT', 'TEACHER'] })
  @IsOptional()
  @IsIn(['STUDENT', 'TEACHER'])
  targetRole?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  programId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  batchId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsDateString()
  expiresAtUtc?: string;
}

export class UpdateNoticeDto {
  @ApiPropertyOptional({ type: String, maxLength: 200 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  body?: string;

  @ApiPropertyOptional({ enum: NoticePriority, enumName: 'NoticePriority' })
  @IsOptional()
  @IsEnum(NoticePriority)
  priority?: NoticePriority;

  @ApiPropertyOptional({ enum: NoticeAudienceType, enumName: 'NoticeAudienceType' })
  @IsOptional()
  @IsEnum(NoticeAudienceType)
  audienceType?: NoticeAudienceType;

  @ApiPropertyOptional({ type: String, enum: ['STUDENT', 'TEACHER'] })
  @IsOptional()
  @IsIn(['STUDENT', 'TEACHER'])
  targetRole?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  programId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  batchId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsDateString()
  expiresAtUtc?: string;
}

export class QueryAdminNoticesDto {
  @ApiPropertyOptional({ enum: NoticeStatus, enumName: 'NoticeStatus' })
  @IsOptional()
  @IsEnum(NoticeStatus)
  status?: NoticeStatus;

  @ApiPropertyOptional({ enum: NoticeAudienceType, enumName: 'NoticeAudienceType' })
  @IsOptional()
  @IsEnum(NoticeAudienceType)
  audienceType?: NoticeAudienceType;
}
