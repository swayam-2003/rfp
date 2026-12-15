import { Type } from 'class-transformer';
import {
  Allow,
  IsArray,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

/** Partial member map: role id or null to revoke. */
export class PatchAccessConfigDto {
  @IsOptional()
  @IsString()
  @IsIn(['bid', 'sales', 'po', 'mgmt', 'viewer'])
  defaultRole?: string;

  @IsOptional()
  @IsIn(['read', 'edit', 'both'])
  mgmtMode?: 'read' | 'edit' | 'both';

  @IsOptional()
  @IsIn(['lead', 'all'])
  teamMode?: 'lead' | 'all';

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  certDays?: number[];

  @Allow()
  @IsOptional()
  @IsObject()
  members?: Record<string, string | null>;

  @Allow()
  @IsOptional()
  @IsObject()
  matrix?: Record<string, Record<string, boolean>>;

  @IsOptional()
  @IsString()
  ownerUserId?: string;
}

export class CreatePersonDto {
  @IsString()
  name!: string;

  @IsString()
  email!: string;

  @IsOptional()
  @IsString()
  department?: string;

  @IsOptional()
  @IsString()
  module?: string;

  @IsOptional()
  @IsString()
  userId?: string;
}

export class UpdatePersonDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  department?: string;

  @IsOptional()
  @IsString()
  module?: string;

  @IsOptional()
  @IsString()
  userId?: string;
}

export class PatchGeneralSettingsDto {
  @IsOptional()
  @IsString()
  company?: string;

  @IsOptional()
  @IsString()
  product?: string;

  @IsOptional()
  @IsString()
  tone?: string;
}

export class AssignMemberDto {
  @IsString()
  userId!: string;

  @IsString()
  @IsIn(['admin', 'bid', 'sales', 'po', 'mgmt', 'viewer'])
  role!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreatePersonDto)
  contact?: CreatePersonDto;
}
