import { Injectable } from '@nestjs/common';
import { FileStoragePort } from './file-storage.port';

@Injectable()
export class MemoryFileStorage extends FileStoragePort {
  private readonly store = new Map<string, Buffer>();

  async put(key: string, body: Buffer, _mimeType: string): Promise<void> {
    this.store.set(key, body);
  }

  async get(key: string): Promise<Buffer> {
    return this.store.get(key) ?? Buffer.alloc(0);
  }

  async signedUrl(key: string, _expiresInSeconds: number): Promise<string> {
    return `memory://${key}`;
  }

  async remove(key: string): Promise<void> {
    this.store.delete(key);
  }
}