import { userFallbackLlm, userOverridesOrgLlm } from './llm-router.resolve';

describe('llm-router.resolve', () => {
  it('ignores personal ollama when org is openai', () => {
    expect(
      userOverridesOrgLlm('openai', {
        provider: 'ollama',
        apiKey: 'ollama',
      }),
    ).toBe(false);
    expect(
      userFallbackLlm({ provider: 'ollama', apiKey: 'ollama' }),
    ).toBe(false);
  });

  it('allows personal openai when org is openai', () => {
    expect(
      userOverridesOrgLlm('openai', {
        provider: 'openai',
        apiKey: 'sk-test',
      }),
    ).toBe(true);
  });
});