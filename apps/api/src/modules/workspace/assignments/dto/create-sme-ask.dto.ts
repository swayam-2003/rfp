import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateSmeAskDto {
  @ApiProperty()
  @IsString()
  rfpId!: string;

  @ApiProperty()
  @IsString()
  requirementId!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  personId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  due?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  note?: string;
}