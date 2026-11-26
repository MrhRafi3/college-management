import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AttendanceStatus } from '../../generated/prisma/client.js';

export class AttendanceRecordInputDto {
  @ApiProperty({ type: String })
  @IsUUID()
  studentProfileId!: string;

  @ApiProperty({ enum: AttendanceStatus, enumName: 'AttendanceStatus' })
  @IsEnum(AttendanceStatus)
  status!: AttendanceStatus;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  remarks?: string;
}

export class SubmitAttendanceSessionDto {
  @ApiProperty({ type: String })
  @IsUUID()
  subjectOfferingId!: string;

  @ApiProperty({ type: String, example: '2026-11-26', description: 'YYYY-MM-DD in Asia/Dhaka' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'sessionDate must be YYYY-MM-DD' })
  sessionDate!: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @ApiProperty({ type: [AttendanceRecordInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AttendanceRecordInputDto)
  records!: AttendanceRecordInputDto[];
}

export class CorrectAttendanceSessionDto {
  @ApiProperty({ type: String, minLength: 5 })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  reason!: string;

  @ApiProperty({ type: [AttendanceRecordInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AttendanceRecordInputDto)
  records!: AttendanceRecordInputDto[];
}

export class QueryAttendanceSessionsDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  subjectOfferingId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  departmentId?: string;
}
