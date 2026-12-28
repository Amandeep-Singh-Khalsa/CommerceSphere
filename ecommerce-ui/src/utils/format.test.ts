import { describe, expect, it } from 'vitest';
import { formatCurrency } from './format';

describe('formatCurrency', () => {
  it('formats USD amounts for display', () => {
    expect(formatCurrency(25)).toBe('$25.00');
  });
});
