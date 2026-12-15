import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { INGEST_UPLOAD_MAX_FILES } from '../ingest-upload.constants';

export class IngestUploadFilePlanDto {
  @ApiProperty()
  @IsString()
  fileName!: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  totalChunks!: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  mimeType?: string;
}

export class StartIngestUploadDto {
  @ApiProperty({ type: [IngestUploadFilePlanDto] })
  @IsArray()
  @ArrayMaxSize(INGEST_UPLOAD_MAX_FILES)
  @ValidateNested({ each: true })
  @Type(() => IngestUploadFilePlanDto)
  files!: IngestUploadFilePlanDto[];
}