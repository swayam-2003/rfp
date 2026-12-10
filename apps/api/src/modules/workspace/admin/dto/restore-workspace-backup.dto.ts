import { ApiProperty } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

export class RestoreWorkspaceBackupDto {
  @ApiProperty()
  @IsString()
  format!: string;

  @ApiProperty({ additionalProperties: true })
  @IsObject()
  collections!: Record<string, Array<{ id: string; data: Record<string, unknown> }>>;

  @ApiProperty({ required: false, additionalProperties: true })
  @IsOptional()
  @IsObject()
  names?: Record<string, string>;

  @ApiProperty({ required: false, additionalProperties: true })
  @IsOptional()
  @IsObject()
  blobs?: Record<string, { b64: string; type?: string }>;
}