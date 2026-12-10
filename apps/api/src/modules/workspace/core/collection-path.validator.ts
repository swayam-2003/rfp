import { BadRequestException } from '@nestjs/common';

export function assertCollectionPath(path: string): string {
  const segments = String(path ?? '').split('/');
  const validLength = segments.length % 2 === 1;
  const safe =
    path &&
    validLength &&
    segments.every((s) => s && s !== '.' && s !== '..' && s.length <= 300);
  if (!safe) {
    throw new BadRequestException({
      code: 'invalid_argument',
      message: 'Bad collection path.',
    });
  }
  return path;
}