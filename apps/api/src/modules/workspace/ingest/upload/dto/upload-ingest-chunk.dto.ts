import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class UploadIngestChunkDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  chunkIndex!: number;
}