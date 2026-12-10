import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

export class PatchRequirementDto {
  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  patch!: Record<string, unknown>;
}