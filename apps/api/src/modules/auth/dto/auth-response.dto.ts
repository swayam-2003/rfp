import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class AuthTokensDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;
}

export class MeResponseDto {
  @ApiProperty()
  userId: string;

  @ApiProperty()
  organizationId: string;

  @ApiProperty({ enum: Role })
  role: Role;

  @ApiProperty()
  email: string;

  @ApiProperty()
  name: string;
}