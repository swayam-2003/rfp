import { Global, Module } from '@nestjs/common';
import { AppConfigModule } from '../../config/app-config.module';
import { SecretsCryptoService } from './secrets-crypto.service';

@Global()
@Module({
  imports: [AppConfigModule],
  providers: [SecretsCryptoService],
  exports: [SecretsCryptoService],
})
export class CryptoModule {}