import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

export class PatchRfpDto {
  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  patch!: Record<string, unknown>;
}