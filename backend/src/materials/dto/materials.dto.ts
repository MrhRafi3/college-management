import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { MaterialStatus } from '../../generated/prisma/client.js';

export class UploadStudyMaterialDto {
  @ApiProperty({ type: String })
  @IsUUID()
  subjectOfferingId!: string;

  @ApiProperty({ type: String, maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ type: String, maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({
    enum: MaterialStatus,
    enumName: 'MaterialStatus',
    default: MaterialStatus.PUBLISHED,
  })
  @IsOptional()
  @IsEnum(MaterialStatus)
  status?: MaterialStatus = MaterialStatus.PUBLISHED;
}

export class UpdateStudyMaterialStatusDto {
  @ApiProperty({ enum: MaterialStatus, enumName: 'MaterialStatus' })
  @IsEnum(MaterialStatus)
  status!: MaterialStatus;
}

export class QueryMaterialsDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  subjectOfferingId?: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ enum: MaterialStatus, enumName: 'MaterialStatus' })
  @IsOptional()
  @IsEnum(MaterialStatus)
  status?: MaterialStatus;
}
