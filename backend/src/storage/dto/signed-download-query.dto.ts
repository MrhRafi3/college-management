import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class SignedDownloadQueryDto {
  @ApiProperty({
    type: String,
    description: 'Object storage key',
    example: 'college_id/2026/11/sample.png',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  key!: string;

  @ApiProperty({
    type: Number,
    description: 'Unix expiration epoch in seconds',
    example: 1795700000,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  exp!: number;

  @ApiProperty({
    type: String,
    description: 'HMAC-SHA256 base64url signature',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  sig!: string;

  @ApiPropertyOptional({
    type: String,
    description: 'Signed URL purpose scope',
    enum: ['download', 'preview'],
    default: 'download',
  })
  @IsOptional()
  @IsString()
  @IsIn(['download', 'preview'])
  purpose?: 'download' | 'preview';

  @ApiPropertyOptional({
    type: String,
    description: 'Requested content disposition',
    enum: ['attachment', 'inline'],
    default: 'attachment',
  })
  @IsOptional()
  @IsString()
  @IsIn(['attachment', 'inline'])
  disposition?: 'attachment' | 'inline';
}
