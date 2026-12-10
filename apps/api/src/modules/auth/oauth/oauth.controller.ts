import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OAuthProviderType } from '@prisma/client';
import type { Response } from 'express';
import { Public } from '../../../common/decorators/public.decorator';
import { OAuthService } from './oauth.service';

@ApiTags('auth')
@Controller('auth/oauth')
export class OAuthController {
  constructor(private readonly oauth: OAuthService) {}

  @Public()
  @Get('providers')
  providers() {
    return this.oauth.listProviders();
  }

  @Public()
  @Get(':provider/start')
  start(@Param('provider') provider: string) {
    return this.oauth.start(parseProvider(provider));
  }

  @Public()
  @Get(':provider/callback')
  async callback(
    @Param('provider') provider: string,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Res() res: Response,
  ) {
    const web = this.oauth.webSignInUrl();
    if (oauthError || !code || !state) {
      res.redirect(302, `${web}?error=access_denied`);
      return;
    }
    try {
      const redirect = await this.oauth.handleCallback(
        parseProvider(provider),
        code,
        state,
      );
      res.redirect(302, redirect);
    } catch {
      res.redirect(302, `${web}?error=sign_in_failed`);
    }
  }

  @Public()
  @Post('exchange')
  exchange(@Query('code') exchangeCode?: string, @Query('exchange') alt?: string) {
    const id = exchangeCode ?? alt;
    if (!id) throw new BadRequestException('Missing exchange code');
    return this.oauth.completeExchange(id);
  }
}

function parseProvider(raw: string): OAuthProviderType {
  const key = raw.toLowerCase().replace(/-/g, '_');
  const map: Record<string, OAuthProviderType> = {
    google: OAuthProviderType.GOOGLE,
    azure_ad: OAuthProviderType.AZURE_AD,
    okta: OAuthProviderType.OKTA,
  };
  const provider = map[key];
  if (!provider) throw new BadRequestException('Unknown OAuth provider');
  return provider;
}