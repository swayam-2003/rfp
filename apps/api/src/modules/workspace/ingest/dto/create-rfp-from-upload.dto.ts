import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class UploadedRequirementDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  ref?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  section?: string;

  @ApiProperty()
  @IsString()
  text!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  mandatory?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  row?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sheet?: string;
}

export class CreateRfpFromUploadDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  buyer?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  tenderNo?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  dueDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiProperty({ type: [UploadedRequirementDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UploadedRequirementDto)
  requirements!: UploadedRequirementDto[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sourceFile?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  deal?: Record<string, unknown>;
}