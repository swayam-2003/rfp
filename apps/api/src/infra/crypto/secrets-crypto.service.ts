import { Injectable, BadRequestException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import { AppConfigService } from '../../config/app-config.service';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;

@Injectable()
export class SecretsCryptoService {
  constructor(private readonly config: AppConfigService) {}

  private key(): Buffer {
    const raw = this.config.env.APP_ENCRYPTION_KEY;
    if (!raw) {
      if (this.config.env.NODE_ENV === 'production') {
        throw new BadRequestException('APP_ENCRYPTION_KEY is not configured');
      }
      return scryptSync('dev-only-insecure-key', 'rfp-studio', 32);
    }
    const buf = Buffer.from(raw, 'base64');
    if (buf.length !== 32) {
      throw new BadRequestException('APP_ENCRYPTION_KEY must be 32 bytes (base64)');
    }
    return buf;
  }

  encrypt(plain: string): string {
    const iv = randomBytes(IV_LEN);
    const cipher = createCipheriv(ALGO, this.key(), iv);
    const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, enc]).toString('base64');
  }

  decrypt(ciphertext: string): string {
    const buf = Buffer.from(ciphertext, 'base64');
    const iv = buf.subarray(0, IV_LEN);
    const tag = buf.subarray(IV_LEN, IV_LEN + 16);
    const data = buf.subarray(IV_LEN + 16);
    const decipher = createDecipheriv(ALGO, this.key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString(
      'utf8',
    );
  }
}