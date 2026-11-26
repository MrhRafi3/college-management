import { ApiProperty } from '@nestjs/swagger';

export class HealthStatusDto {
  @ApiProperty({ type: String, example: 'ok', enum: ['ok'] })
  status!: 'ok';

  @ApiProperty({ type: String, example: 'up', enum: ['up'] })
  database!: 'up';

  @ApiProperty({ type: String, example: '2026-11-26T12:00:00.000Z' })
  timestampUtc!: string;

  @ApiProperty({ type: String, example: 'local', enum: ['local', 's3'] })
  storageDriver!: 'local' | 's3';
}
