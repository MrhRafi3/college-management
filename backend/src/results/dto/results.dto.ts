import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ExamStatus } from '../../generated/prisma/client.js';

export class GradingBandInputDto {
  @ApiProperty({ type: Number, minimum: 0, maximum: 100 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  minPercentage!: number;

  @ApiProperty({ type: Number, minimum: 0, maximum: 100 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  maxPercentage!: number;

  @ApiProperty({ type: String, example: 'A+' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(16)
  letterGrade!: string;

  @ApiProperty({ type: Number, minimum: 0, maximum: 5 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  gradePoint!: number;
}

export class CreateGradingScaleDto {
  @ApiProperty({ type: String })
  @IsUUID()
  programId!: string;

  @ApiProperty({ type: String, example: 'Diploma 4.00 Scale' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({ type: [GradingBandInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => GradingBandInputDto)
  bands!: GradingBandInputDto[];
}

export class ExamComponentInputDto {
  @ApiProperty({ type: String, example: 'Midterm' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({ type: Number, minimum: 1, maximum: 1000 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(1000)
  maxMarks!: number;

  @ApiPropertyOptional({ type: Number, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sequenceOrder?: number = 1;
}

export class CreateExamDto {
  @ApiProperty({ type: String })
  @IsUUID()
  subjectOfferingId!: string;

  @ApiProperty({ type: String, maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  gradingScaleId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsDateString()
  examDateUtc?: string;

  @ApiPropertyOptional({ type: String, maxLength: 120, example: 'Room 302 / Main Hall' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  venue?: string;

  @ApiProperty({ type: [ExamComponentInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ExamComponentInputDto)
  components!: ExamComponentInputDto[];
}

export class ExamMarkEntryInputDto {
  @ApiProperty({ type: String })
  @IsUUID()
  examComponentId!: string;

  @ApiProperty({ type: String })
  @IsUUID()
  studentProfileId!: string;

  @ApiProperty({ type: Number, minimum: 0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  marksObtained!: number;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  remarks?: string;
}

export class SubmitExamMarksDto {
  @ApiProperty({ type: [ExamMarkEntryInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ExamMarkEntryInputDto)
  marks!: ExamMarkEntryInputDto[];
}

export class QueryExamsDto {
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
  termId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @ApiPropertyOptional({ enum: ExamStatus, enumName: 'ExamStatus' })
  @IsOptional()
  @IsEnum(ExamStatus)
  status?: ExamStatus;
}
