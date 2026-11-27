import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { AssignmentStatus, SubmissionStatus } from '../../generated/prisma/client.js';

export class CreateAssignmentDto {
  @ApiProperty({ type: String })
  @IsUUID()
  subjectOfferingId!: string;

  @ApiProperty({ type: String, maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiProperty({ type: String })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  instructions!: string;

  @ApiProperty({ type: String })
  @IsDateString()
  dueAtUtc!: string;

  @ApiProperty({ type: Number, minimum: 1, maximum: 1000 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(1000)
  maxMarks!: number;

  @ApiPropertyOptional({ type: Boolean, default: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  allowResubmission?: boolean = false;

  @ApiPropertyOptional({
    enum: AssignmentStatus,
    enumName: 'AssignmentStatus',
    default: AssignmentStatus.PUBLISHED,
  })
  @IsOptional()
  @IsEnum(AssignmentStatus)
  status?: AssignmentStatus = AssignmentStatus.PUBLISHED;
}

export class SubmitAssignmentDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  textContent?: string;
}

export class GradeSubmissionDto {
  @ApiProperty({ type: Number, minimum: 0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  marksAwarded!: number;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  feedback?: string;
}

export class ReviewSubmissionDto {
  @ApiProperty({
    enum: [SubmissionStatus.UNDER_REVIEW, SubmissionStatus.RETURNED_FOR_REVISION],
    enumName: 'ReviewSubmissionStatus',
  })
  @IsIn([SubmissionStatus.UNDER_REVIEW, SubmissionStatus.RETURNED_FOR_REVISION])
  status!: 'UNDER_REVIEW' | 'RETURNED_FOR_REVISION';

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  feedback?: string;
}

export class QueryAssignmentsDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  subjectOfferingId?: string;

  @ApiPropertyOptional({ enum: AssignmentStatus, enumName: 'AssignmentStatus' })
  @IsOptional()
  @IsEnum(AssignmentStatus)
  status?: AssignmentStatus;
}
