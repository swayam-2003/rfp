import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { AppConfigService } from '../../config/app-config.service';
import { AuthUser, JwtPayload } from '../../common/types/auth-user';
import { PrismaService } from '../../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: AppConfigService,
  ) {}

  async register(dto: RegisterDto) {
    if (!this.config.allowSelfRegister) {
      throw new ConflictException('Self-service registration is disabled');
    }
    const existing = await this.prisma.user.findFirst({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const org = await this.prisma.organization.create({
      data: { name: dto.organizationName, settings: {} },
    });

    const user = await this.prisma.user.create({
      data: {
        organizationId: org.id,
        email: dto.email,
        name: dto.name,
        role: Role.ADMIN,
        passwordHash,
      },
    });

    return this.issueTokens(user.id, user.organizationId, user.role);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findFirst({
      where: { email: dto.email, isActive: true },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.passwordHash) {
      throw new UnauthorizedException('Use your organization SSO provider');
    }
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.issueTokens(user.id, user.organizationId, user.role);
  }

  async me(user: AuthUser) {
    const row = await this.prisma.user.findFirst({
      where: { id: user.userId, organizationId: user.organizationId },
    });
    if (!row) {
      throw new UnauthorizedException();
    }
    return {
      userId: row.id,
      organizationId: row.organizationId,
      role: row.role,
      email: row.email,
      name: row.name,
    };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.jwt.refreshSecret,
      });
      return this.issueTokens(
        payload.sub,
        payload.organizationId,
        payload.role,
      );
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  issueTokensPublic(userId: string, organizationId: string, role: Role) {
    return this.issueTokens(userId, organizationId, role);
  }

  private async issueTokens(userId: string, organizationId: string, role: Role) {
    const payload: JwtPayload = { sub: userId, organizationId, role };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: this.config.jwt.secret,
      expiresIn: this.config.jwt.expiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: this.config.jwt.refreshSecret,
      expiresIn: this.config.jwt.refreshExpiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });
    return { accessToken, refreshToken };
  }
}