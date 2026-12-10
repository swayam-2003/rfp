export abstract class FileStoragePort {
  abstract put(key: string, body: Buffer, mimeType: string): Promise<void>;
  abstract get(key: string): Promise<Buffer>;
  abstract signedUrl(key: string, expiresInSeconds: number): Promise<string>;
  abstract remove(key: string): Promise<void>;
}