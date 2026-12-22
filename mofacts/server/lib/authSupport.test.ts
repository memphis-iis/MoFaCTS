import { expect } from 'chai';
import { createAuthSupport } from './authSupport';

describe('required startup settings', function() {
  const env = process.env;

  afterEach(function() {
    process.env = env;
  });

  function startupError(gateway: string): string {
    process.env = { ...env, MOFACTS_OPENROUTER_API_BASE_URL: gateway };
    const { assertRequiredMeteorSettings } = createAuthSupport({ serverConsole() {} } as any);
    try {
      assertRequiredMeteorSettings();
      return '';
    } catch (error) {
      return (error as Error).message;
    }
  }

  it('reports an invalid OpenRouter gateway address without repeating it', function() {
    expect(startupError('https://gateway.operator.test/v1')).not.to.include('MOFACTS_OPENROUTER_API_BASE_URL');
    const message = startupError('https://user:private@gateway.operator.test/v1');
    expect(message).to.include('MOFACTS_OPENROUTER_API_BASE_URL (must not contain credentials');
    expect(message).not.to.include('private');
  });
});
