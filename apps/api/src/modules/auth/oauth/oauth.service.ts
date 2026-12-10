import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OAuthProviderType, Role } from '@prisma/client';
import { randomUUID } from 'crypto';
import { AppConfigService } from '../../../config/app-config.service';
import { PrismaService } from '../../../database/prisma.service';
import { AuthService } from '../auth.service';
import { GoogleOAuthProvider } from './google-oauth.provider';
import { OAuthProviderPort } from './oauth-provider.port';

type OAuthStatePayload = { nonce: string };

@Injectable()
export class OAuthService {
  private readonly providers: OAuthProviderPort[];

  constructor(
    private readonly config: AppConfigService,
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
    google: GoogleOAuthProvider,
  ) {
    this.providers = [google];
  }

  webSignInUrl() {
    return this.config.oauth.webCallbackUrl;
  }

  listProviders() {
    return this.providers
      .filter((p) => p.enabled)
      .map((p) => ({
        id: p.provider,
        label: labelFor(p.provider),
      }));
  }

  start(provider: OAuthProviderType) {
    const impl = this.getProvider(provider);
    const state = this.jwt.sign(
      { nonce: randomUUID() } satisfies OAuthStatePayload,
      {
        secret: this.config.jwt.secret,
        expiresIn: '10m',
      },
    );
    return { url: impl.buildAuthorizeUrl(state) };
  }

  async handleCallback(provider: OAuthProviderType, code: string, state: string) {
    this.verifyState(state);
    const impl = this.getProvider(provider);
    const profile = await impl.exchangeAuthorizationCode(code);
    this.assertEmailAllowed(profile.email);
    const user = await this.resolveUser(provider, profile);
    const exchange = await this.createExchangeCode(user.id);
    const web = this.config.oauth.webCallbackUrl;
    return `${web}?exchange=${exchange}`;
  }

  async completeExchange(exchangeCode: string) {
    const row = await this.prisma.authExchangeCode.findUnique({
      where: { id: exchangeCode },
    });
    if (!row || row.usedAt || row.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired sign-in session');
    }
    await this.prisma.authExchangeCode.update({
      where: { id: exchangeCode },
      data: { usedAt: new Date() },
    });
    const user = await this.prisma.user.findUnique({ where: { id: row.userId } });
    if (!user?.isActive) {
      throw new UnauthorizedException('Account inactive');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastSignInAt: new Date() },
    });
    return this.auth.issueTokensPublic(
      user.id,
      user.organizationId,
      user.role,
    );
  }

  private getProvider(provider: OAuthProviderType) {
    const impl = this.providers.find((p) => p.provider === provider);
    if (!impl?.enabled) {
      throw new NotFoundException('OAuth provider not configured');
    }
    return impl;
  }

  private verifyState(state: string) {
    try {
      this.jwt.verify(state, { secret: this.config.jwt.secret });
    } catch {
      throw new UnauthorizedException('Invalid OAuth state');
    }
  }

  private assertEmailAllowed(email: string) {
    const domains = this.config.oauth.allowedEmailDomains;
    if (!domains.length) return;
    const domain = email.split('@')[1]?.toLowerCase();
    if (!domain || !domains.includes(domain)) {
      throw new ForbiddenException('Email domain not allowed for this workspace');
    }
  }

  private async resolveOrganizationId() {
    const configured = this.config.oauth.xpediooOrgId;
    if (configured) {
      const org = await this.prisma.organization.findUnique({
        where: { id: configured },
      });
      if (org) return org.id;
    }
    const org = await this.prisma.organization.findFirst({
      orderBy: { createdAt: 'asc' },
    });
    if (!org) {
      throw new ForbiddenException('Organization not provisioned');
    }
    return org.id;
  }

  private async resolveUser(
    provider: OAuthProviderType,
    profile: Awaited<
      ReturnType<OAuthProviderPort['exchangeAuthorizationCode']>
    >,
  ) {
    const existingIdentity = await this.prisma.userIdentity.findUnique({
      where: {
        provider_providerSubject: {
          provider,
          providerSubject: profile.subject,
        },
      },
      include: { user: true },
    });
    if (existingIdentity?.user) {
      return existingIdentity.user;
    }

    const organizationId = await this.resolveOrganizationId();
    const byEmail = await this.prisma.user.findFirst({
      where: { organizationId, email: profile.email },
    });
    if (byEmail) {
      await this.prisma.userIdentity.create({
        data: {
          userId: byEmail.id,
          provider,
          providerSubject: profile.subject,
          email: profile.email,
        },
      });
      if (profile.picture && !byEmail.avatarUrl) {
        await this.prisma.user.update({
          where: { id: byEmail.id },
          data: { avatarUrl: profile.picture },
        });
      }
      return byEmail;
    }

    if (!this.config.allowSelfRegister) {
      throw new ForbiddenException(
        'No account found for this email. Contact your administrator.',
      );
    }

    const defaultRole =
      this.config.oauth.defaultSsoRole ?? Role.CONTRIBUTOR;

    const user = await this.prisma.user.create({
      data: {
        organizationId,
        email: profile.email,
        name: profile.name,
        role: defaultRole,
        avatarUrl: profile.picture ?? null,
        passwordHash: null,
        identities: {
          create: {
            provider,
            providerSubject: profile.subject,
            email: profile.email,
          },
        },
      },
    });
    return user;
  }

  private async createExchangeCode(userId: string) {
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);
    const row = await this.prisma.authExchangeCode.create({
      data: { userId, expiresAt },
    });
    return row.id;
  }
}

function labelFor(provider: OAuthProviderType) {
  switch (provider) {
    case OAuthProviderType.GOOGLE:
      return 'Google';
    case OAuthProviderType.AZURE_AD:
      return 'Microsoft';
    case OAuthProviderType.OKTA:
      return 'Okta';
    default:
      return provider;
  }
}