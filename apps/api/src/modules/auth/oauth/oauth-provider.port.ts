import { OAuthProviderType } from '@prisma/client';

export type OAuthProfile = {
  subject: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified: boolean;
};

export abstract class OAuthProviderPort {
  abstract readonly provider: OAuthProviderType;
  abstract readonly enabled: boolean;
  abstract buildAuthorizeUrl(state: string): string;
  abstract exchangeAuthorizationCode(code: string): Promise<OAuthProfile>;
}