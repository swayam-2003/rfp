import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthUser } from '../../common/types/auth-user';
import { LlmRouterService } from '../ai/llm-router.service';
import { UserAiService } from './user-ai.service';
import type { AiProviderId } from './user-ai.types';

class PatchUserAiDto {
  @IsEnum(['fake', 'openai', 'anthropic', 'gemini', 'openrouter', 'ollama'])
  provider: AiProviderId;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  apiKey?: string;

  @IsOptional()
  @IsBoolean()
  clearKey?: boolean;
}

class TestUserAiDto {
  @IsEnum(['fake', 'openai', 'anthropic', 'gemini', 'openrouter', 'ollama'])
  provider: AiProviderId;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  apiKey?: string;
}

@ApiTags('users')
@ApiBearerAuth()
@Controller('users/me/ai')
export class UserAiController {
  constructor(
    private readonly userAi: UserAiService,
    private readonly llmRouter: LlmRouterService,
  ) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.userAi.getPublicConfig(user.userId);
  }

  @Patch()
  patch(@CurrentUser() user: AuthUser, @Body() dto: PatchUserAiDto) {
    return this.userAi.updateConfig(user.userId, dto);
  }

  @Post('test')
  test(@CurrentUser() user: AuthUser, @Body() dto: TestUserAiDto) {
    return this.llmRouter.testConnection(user.userId, dto);
  }

  @Post('clear')
  clear(@CurrentUser() user: AuthUser) {
    return this.userAi.clearConfig(user.userId);
  }
}