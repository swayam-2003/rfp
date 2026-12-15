import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PatchRfpDto } from './patch-rfp.dto';

describe('PatchRfpDto', () => {
  it('keeps nested go/no-go fields under whitelist validation', async () => {
    const dto = plainToInstance(PatchRfpDto, {
      patch: {
        goDecision: 'No-Go',
        goReason: 'nope',
        stage: 'No Go',
        decidedAt: 1_700_000_000_000,
      },
    });
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(errors).toHaveLength(0);
    expect(dto.patch.goDecision).toBe('No-Go');
    expect(dto.patch.goReason).toBe('nope');
  });
});