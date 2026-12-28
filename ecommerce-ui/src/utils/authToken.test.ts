import { describe, expect, it } from 'vitest';
import { buildUserFromAuth } from './authToken';

describe('buildUserFromAuth', () => {
  it('uses auth response fields for the UI user model', () => {
    const user = buildUserFromAuth({
      accessToken: 'bad-token',
      tokenType: 'Bearer',
      expiresInMs: 3600000,
      email: 'admin@ecommerce.local',
      name: 'Admin',
      role: 'ADMIN'
    });

    expect(user).toMatchObject({
      email: 'admin@ecommerce.local',
      name: 'Admin',
      role: 'ADMIN'
    });
  });
});
