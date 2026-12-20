import { describe, it, expect } from 'vitest';
import { reportSchema } from '../src/schemas/reportSchema';
import fixtures from '../../docs/fixtures/validation-cases.json';

describe('reportSchema (fixtures compartidos)', () => {
  it.each(fixtures.valid)('acepta caso válido: $name', (testCase) => {
    const result = reportSchema.safeParse(testCase.data);
    expect(result.success).toBe(true);
    if (result.success && testCase.expected) {
      if (testCase.expected.celular) {
        expect(result.data.celular).toBe(testCase.expected.celular);
      }
      if (testCase.expected.correo) {
        expect(result.data.correo).toBe(testCase.expected.correo);
      }
    }
  });

  it.each(fixtures.invalid)('rechaza caso inválido: $name', (testCase) => {
    const result = reportSchema.safeParse(testCase.data);
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((i) => i.path.join('.'));
      expect(fields).toContain(testCase.field);
    }
  });
});

