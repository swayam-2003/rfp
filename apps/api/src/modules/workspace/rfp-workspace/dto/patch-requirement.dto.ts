import { ApiProperty } from '@nestjs/swagger';
import { Allow, IsObject } from 'class-validator';

export class PatchRequirementDto {
  @Allow()
  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  patch!: Record<string, unknown>;
}