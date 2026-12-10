import { Injectable } from '@nestjs/common';
import { OAuthProviderType } from '@prisma/client';
import { AppConfigService } from '../../../config/app-config.service';
import { OAuthProfile, OAuthProviderPort } from './oauth-provider.port';

type GoogleTokenResponse = {
  access_token: string;
  id_token?: string;
  token_type: string;
};

type GoogleUserInfo = {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
};

@Injectable()
export class GoogleOAuthProvider extends OAuthProviderPort {
  readonly provider = OAuthProviderType.GOOGLE;

  constructor(private readonly config: AppConfigService) {
    super();
  }

  get enabled(): boolean {
    return Boolean(
      this.config.oauth.google.clientId &&
        this.config.oauth.google.clientSecret &&
        this.config.oauth.google.redirectUri,
    );
  }

  buildAuthorizeUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.config.oauth.google.clientId,
      redirect_uri: this.config.oauth.google.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      access_type: 'online',
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  }

  async exchangeAuthorizationCode(code: string): Promise<OAuthProfile> {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.config.oauth.google.clientId,
        client_secret: this.config.oauth.google.clientSecret,
        redirect_uri: this.config.oauth.google.redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) {
      throw new Error('Google token exchange failed');
    }
    const token = (await tokenRes.json()) as GoogleTokenResponse;
    const userRes = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      { headers: { Authorization: `Bearer ${token.access_token}` } },
    );
    if (!userRes.ok) {
      throw new Error('Google userinfo failed');
    }
    const info = (await userRes.json()) as GoogleUserInfo;
    if (!info.email_verified) {
      throw new Error('Google email not verified');
    }
    return {
      subject: info.sub,
      email: info.email.toLowerCase(),
      name: info.name ?? info.email.split('@')[0],
      picture: info.picture,
      emailVerified: true,
    };
  }
}