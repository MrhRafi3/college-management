import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { AccountStatus } from '../../generated/prisma/client.js';

export class QueryAdminStudentsDto {
  @ApiPropertyOptional({ type: String, description: 'Search by name, email, or Student ID' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: AccountStatus, enumName: 'AccountStatus' })
  @IsOptional()
  @IsEnum(AccountStatus)
  accountStatus?: AccountStatus;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  programId?: string;

  @ApiPropertyOptional({ type: Number, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ type: Number, default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class UpdateStudentEnrollmentDto {
  @IsUUID()
  programId!: string;

  @IsUUID()
  departmentId!: string;

  @IsUUID()
  sessionId!: string;

  @IsUUID()
  termId!: string;

  @IsUUID()
  batchId!: string;

  @IsUUID()
  sectionId!: string;
}
