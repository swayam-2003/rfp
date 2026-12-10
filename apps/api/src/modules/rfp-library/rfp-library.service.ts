import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import { AppConfigService } from '../../config/app-config.service';

export type LibraryFile = {
  name: string;
  relativePath: string;
  kind: 'file' | 'directory';
  size?: number;
  mimeType?: string;
  extension?: string;
};

export type LibraryClient = {
  slug: string;
  name: string;
  fileCount: number;
};

const SKIP_FILES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini']);

@Injectable()
export class RfpLibraryService {
  private resolvedRoot: string | null = null;

  constructor(private readonly config: AppConfigService) {}

  resolveRoot(): string {
    if (this.resolvedRoot) return this.resolvedRoot;
    const configured = this.config.env.RFP_LIBRARY_ROOT?.trim();
    const root = configured
      ? path.resolve(configured)
      : path.resolve(process.cwd(), '../../RFP');
    this.resolvedRoot = root;
    return root;
  }

  private clientDir(clientSlug: string): string {
    const safe = path.basename(clientSlug);
    if (!safe || safe !== clientSlug) {
      throw new BadRequestException('Invalid client');
    }
    const full = path.join(this.resolveRoot(), safe);
    if (!full.startsWith(this.resolveRoot())) {
      throw new BadRequestException('Invalid path');
    }
    return full;
  }

  private resolveRelative(clientSlug: string, relativePath = ''): string {
    const base = this.clientDir(clientSlug);
    const normalized = path
      .normalize(relativePath)
      .replace(/^(\.\.(\/|\\|$))+/, '');
    const full = path.join(base, normalized);
    if (!full.startsWith(base)) {
      throw new BadRequestException('Path escapes client folder');
    }
    return full;
  }

  async listClients(): Promise<LibraryClient[]> {
    const root = this.resolveRoot();
    try {
      await fs.access(root);
    } catch {
      return [];
    }
    const entries = await fs.readdir(root, { withFileTypes: true });
    const clients: LibraryClient[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const count = await this.countFiles(
        path.join(root, entry.name),
      );
      clients.push({
        slug: entry.name,
        name: entry.name,
        fileCount: count,
      });
    }
    return clients.sort((a, b) => a.name.localeCompare(b.name));
  }

  private async countFiles(dir: string): Promise<number> {
    let count = 0;
    const walk = async (d: string) => {
      const items = await fs.readdir(d, { withFileTypes: true });
      for (const item of items) {
        const full = path.join(d, item.name);
        if (item.isDirectory()) await walk(full);
        else if (item.isFile() && !SKIP_FILES.has(item.name.toLowerCase())) {
          count += 1;
        }
      }
    };
    await walk(dir);
    return count;
  }

  async listEntries(
    clientSlug: string,
    relativePath = '',
  ): Promise<LibraryFile[]> {
    const full = this.resolveRelative(clientSlug, relativePath);
    try {
      await fs.access(full);
    } catch {
      throw new NotFoundException('Folder not found');
    }
    const stat = await fs.stat(full);
    if (!stat.isDirectory()) {
      throw new BadRequestException('Not a directory');
    }
    const items = await fs.readdir(full, { withFileTypes: true });
    const clientRoot = this.clientDir(clientSlug);
    const result: LibraryFile[] = [];
    for (const item of items) {
      if (SKIP_FILES.has(item.name.toLowerCase())) continue;
      const itemPath = path.join(full, item.name);
      const rel = path
        .relative(clientRoot, itemPath)
        .split(path.sep)
        .join('/');
      if (item.isDirectory()) {
        result.push({ name: item.name, relativePath: rel, kind: 'directory' });
      } else if (item.isFile()) {
        const st = await fs.stat(itemPath);
        const ext = path.extname(item.name).slice(1).toLowerCase();
        result.push({
          name: item.name,
          relativePath: rel,
          kind: 'file',
          size: st.size,
          extension: ext,
          mimeType: mimeForExt(ext),
        });
      }
    }
    return result.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }

  async openFile(clientSlug: string, relativePath: string) {
    const full = this.resolveRelative(clientSlug, relativePath);
    const stat = await fs.stat(full).catch(() => {
      throw new NotFoundException('File not found');
    });
    if (!stat.isFile()) {
      throw new BadRequestException('Not a file');
    }
    const ext = path.extname(full).slice(1).toLowerCase();
    return {
      fullPath: full,
      mimeType: mimeForExt(ext),
      size: stat.size,
      name: path.basename(full),
    };
  }
}

function mimeForExt(ext: string): string {
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    md: 'text/markdown',
    html: 'text/html',
    mp4: 'video/mp4',
  };
  return map[ext] ?? 'application/octet-stream';
}