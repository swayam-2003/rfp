import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  Allow,
  IsArray,
  IsBoolean,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
// IsArray used for libraryPairs / tags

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
  @IsNumber()
  row?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sheet?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  answer?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  compliance?: string;
}

export class LibraryPairDto {
  @ApiProperty()
  @IsString()
  q!: string;

  @ApiProperty()
  @IsString()
  a!: string;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  tags?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  section?: string;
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

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  segment?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  vertical?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  value?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  emd?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  issueDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  preBidDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  mode?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  contact?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  validity?: string;

  @Allow()
  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  card?: Record<string, unknown>;

  @Allow()
  @ApiProperty({ type: [UploadedRequirementDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UploadedRequirementDto)
  requirements!: UploadedRequirementDto[];

  @ApiProperty({ required: false, type: [LibraryPairDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LibraryPairDto)
  libraryPairs?: LibraryPairDto[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sourceFile?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  deal?: Record<string, unknown>;
}