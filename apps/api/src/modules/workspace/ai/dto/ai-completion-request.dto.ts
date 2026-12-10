import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsObject, IsOptional, IsString } from 'class-validator';

export class AiCompletionRequestDto {
  @ApiProperty()
  @IsString()
  prompt!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  json?: boolean;

  @ApiProperty({ required: false, description: 'Ask XpediOo screen + RFP context' })
  @IsOptional()
  @IsObject()
  context?: Record<string, unknown>;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  purpose?: string;
}