import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import FormData from 'form-data';
import { AppConfigService } from '../../config/app-config.service';
import { FileStoragePort } from './file-storage.port';

@Injectable()
export class SeaweedFsFileStorage extends FileStoragePort {
  private readonly logger = new Logger(SeaweedFsFileStorage.name);
  private readonly filerBase: string;
  private readonly publicBase: string;

  constructor(config: AppConfigService) {
    super();
    const filer = config.objectStorage.seaweed.filerUrl;
    this.filerBase = filer.replace(/\/$/, '');
    this.publicBase = (
      config.objectStorage.seaweed.publicUrl || filer
    ).replace(/\/$/, '');
  }

  private filerPath(objectKey: string): string {
    const normalized = objectKey.replace(/^\/+/, '').replace(/\/{2,}/g, '/');
    return `${this.filerBase}/${normalized}`;
  }

  async put(key: string, body: Buffer, mimeType: string): Promise<void> {
    const url = this.filerPath(key);
    const form = new FormData();
    form.append('file', body, {
      filename: key.split('/').pop() ?? 'file',
      contentType: mimeType,
    });
    try {
      await axios.post(url, form, {
        headers: form.getHeaders(),
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      });
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      const text = axios.isAxiosError(error)
        ? String(error.response?.data ?? error.message)
        : String(error);
      this.logger.error(`SeaweedFS put failed ${status ?? ''}: ${text}`);
      throw new Error(`Object storage upload failed (${status ?? 'unknown'})`);
    }
  }

  async get(key: string): Promise<Buffer> {
    const url = this.filerPath(key);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Object storage read failed (${response.status})`);
    }
    const bytes = await response.arrayBuffer();
    return Buffer.from(bytes);
  }

  signedUrl(key: string, _expiresInSeconds: number): Promise<string> {
    const normalized = key.replace(/^\/+/, '');
    return Promise.resolve(`${this.publicBase}/${normalized}`);
  }

  async remove(key: string): Promise<void> {
    const url = this.filerPath(key);
    const response = await fetch(url, { method: 'DELETE' });
    if (!response.ok && response.status !== 404) {
      throw new Error(`Object storage delete failed (${response.status})`);
    }
  }

  async ping(): Promise<boolean> {
    try {
      const response = await fetch(this.filerBase, { method: 'HEAD' });
      return response.ok || response.status === 404;
    } catch {
      return false;
    }
  }
}