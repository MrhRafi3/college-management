import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ProvisionTeacherDto {
  @ApiProperty({ type: String, example: 'Farhana Karim' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  fullName!: string;

  @ApiProperty({ type: String, example: 'farhana.cst@saic.edu.example' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @ApiProperty({ type: String })
  @IsUUID()
  departmentId!: string;

  @ApiProperty({ type: String, example: 'Lecturer' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  designation!: string;

  @ApiPropertyOptional({ type: String, example: 'T-CST-01' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  employeeCode?: string;

  @ApiPropertyOptional({ type: String, example: 'BSc in CSE' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  qualification?: string;

  @ApiPropertyOptional({ type: String, enum: ['invite', 'password'], default: 'invite' })
  @IsOptional()
  @IsIn(['invite', 'password'])
  mode?: 'invite' | 'password';

  @ApiPropertyOptional({ type: String, minLength: 8 })
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  initialPassword?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  subjectOfferingIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  permissionCodes?: string[];
}

export class UpdateTeacherAssignmentsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  subjectOfferingIds!: string[];
}

export class UpdateTeacherPermissionsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  permissionCodes!: string[];
}
