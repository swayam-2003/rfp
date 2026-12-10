import { Module } from '@nestjs/common';
import { CryptoModule } from '../../infra/crypto/crypto.module';
import { UserAiService } from './user-ai.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [CryptoModule],
  controllers: [UsersController],
  providers: [UsersService, UserAiService],
  exports: [UsersService, UserAiService],
})
export class UsersModule {}