import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterStudentDto {
  @ApiProperty({ type: String, example: 'Rahim Uddin' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  fullName!: string;

  @ApiProperty({ type: String, example: 'rahim.cst@saic.edu.example' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ type: String, example: '+8801711000001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  phone!: string;

  @ApiProperty({ type: String, minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ type: String, example: 'SAIC-CST-2025-001' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  studentIdNumber!: string;

  @ApiProperty({ type: String })
  @IsUUID()
  programId!: string;

  @ApiProperty({ type: String })
  @IsUUID()
  departmentId!: string;

  @ApiProperty({ type: String })
  @IsUUID()
  sessionId!: string;

  @ApiProperty({ type: String })
  @IsUUID()
  termId!: string;

  @ApiProperty({ type: String })
  @IsUUID()
  batchId!: string;

  @ApiProperty({ type: String })
  @IsUUID()
  sectionId!: string;
}

export class ResubmitVerificationDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  studentIdNumber?: string;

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
}

export class ApproveVerificationDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNotes?: string;
}

export class RejectVerificationDto {
  @ApiProperty({ type: String, minLength: 5 })
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  @MaxLength(1000)
  rejectionReason!: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNotes?: string;
}
