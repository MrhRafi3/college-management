import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { RoutineStatus, Weekday } from '../../generated/prisma/client.js';

export class CreateRoutineEntryDto {
  @ApiProperty({ type: String })
  @IsUUID()
  subjectOfferingId!: string;

  @ApiProperty({ type: String })
  @IsUUID()
  teacherProfileId!: string;

  @ApiProperty({ enum: Weekday, enumName: 'Weekday' })
  @IsEnum(Weekday)
  weekday!: Weekday;

  @ApiProperty({ type: String, example: '09:00', description: '24-hour HH:mm in Asia/Dhaka' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'startTime must be HH:mm (00:00–23:59)' })
  startTime!: string;

  @ApiProperty({ type: String, example: '10:00', description: '24-hour HH:mm in Asia/Dhaka' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'endTime must be HH:mm (00:00–23:59)' })
  endTime!: string;

  @ApiProperty({ type: String, example: 'Room 302' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  room!: string;
}

export class UpdateRoutineEntryDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  teacherProfileId?: string;

  @ApiPropertyOptional({ enum: Weekday, enumName: 'Weekday' })
  @IsOptional()
  @IsEnum(Weekday)
  weekday?: Weekday;

  @ApiPropertyOptional({ type: String, example: '09:00' })
  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'startTime must be HH:mm (00:00–23:59)' })
  startTime?: string;

  @ApiPropertyOptional({ type: String, example: '10:00' })
  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'endTime must be HH:mm (00:00–23:59)' })
  endTime?: string;

  @ApiPropertyOptional({ type: String, example: 'Room 302' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  room?: string;
}

export class QueryRoutineDto {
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
  termId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  batchId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @ApiPropertyOptional({ enum: RoutineStatus, enumName: 'RoutineStatus' })
  @IsOptional()
  @IsEnum(RoutineStatus)
  status?: RoutineStatus;

  @ApiPropertyOptional({ enum: Weekday, enumName: 'Weekday' })
  @IsOptional()
  @IsEnum(Weekday)
  weekday?: Weekday;
}
