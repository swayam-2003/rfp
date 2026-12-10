import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class PatchDocumentDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(512)
  title?: string;
}