import { Role } from '@prisma/client';

export interface JwtPayload {
  sub: string;
  organizationId: string;
  role: Role;
}

export class AuthUser {
  userId!: string;
  organizationId!: string;
  role!: Role;
}