import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsObject, IsOptional, IsString } from 'class-validator';

export class WriteDocumentDto {
  @ApiProperty({ enum: ['set', 'update', 'delete'] })
  @IsIn(['set', 'update', 'delete'])
  op!: 'set' | 'update' | 'delete';

  @ApiProperty()
  @IsString()
  path!: string;

  @ApiProperty()
  @IsString()
  id!: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  data?: Record<string, unknown>;
}