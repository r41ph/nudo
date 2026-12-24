import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pool } from '#api/config/db.js';
import { JWT_SECRET } from '#api/constants/auth.constants.js';
import { createApp } from '../app.js';
import { createUser } from '../test/seed.js';
import { TEST_APP_OPTIONS } from '../test/test.constants.js';
import { verifyToken } from './utils.js';

const app = createApp(TEST_APP_OPTIONS);

describe('POST /auth/register', () => {
  it('creates a user and returns a token', async () => {
    const email = `register-${Date.now()}@test.local`;
    const res = await request(app)
      .post('/auth/register')
      .send({ email, password: 'password123', displayName: 'Reg' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({ email, displayName: 'Reg' });
    expect(res.body.user.id).toBeTruthy();
  });

  it('rejects missing credentials with 400', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'no-password@test.local' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'missing_credentials' });
  });

  it('rejects a duplicate email with 409', async () => {
    const user = await createUser();

    const res = await request(app)
      .post('/auth/register')
      .send({ email: user.email, password: 'password123' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'email_taken' });
  });
});

describe('unexpected failures', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(['/auth/register', '/auth/login'])(
    'returns 500 from %s without leaking the cause',
    async (path) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(pool, 'query').mockImplementation(() => {
        throw new Error('connection refused');
      });

      const res = await request(app)
        .post(path)
        .send({ email: 'a@test.local', password: 'password123' });

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: 'internal_error' });
    }
  );
});

describe('POST /auth/login', () => {
  it('returns a token for valid credentials', async () => {
    const user = await createUser({ password: 'secret123' });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: user.email, password: 'secret123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.id).toBe(user.id);
  });

  it('rejects a wrong password with 401', async () => {
    const user = await createUser({ password: 'secret123' });

    const res = await request(app)
      .post('/auth/login')
      .send({ email: user.email, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'invalid_credentials' });
  });

  it('rejects an unknown email with 401', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'nobody@test.local', password: 'whatever' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'invalid_credentials' });
  });

  it('rejects missing credentials with 400', async () => {
    const res = await request(app).post('/auth/login').send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'missing_credentials' });
  });
});

describe('POST /auth/refresh', () => {
  it('issues a valid token from a valid token', async () => {
    const user = await createUser();

    const res = await request(app)
      .post('/auth/refresh')
      .set('Authorization', `Bearer ${user.token}`);

    expect(res.status).toBe(200);
    expect(verifyToken(res.body.token)).toMatchObject({
      userId: user.id,
      email: user.email,
      exp: verifyToken(user.token)?.exp,
    });
  });

  it('rejects a missing token with 401', async () => {
    const res = await request(app).post('/auth/refresh');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'missing_token' });
  });

  it('rejects an expired token with 401', async () => {
    const user = await createUser();
    // Negative expiresIn => exp is already in the past, so verify() rejects it.
    const expired = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        authTime: Math.floor(Date.now() / 1000) - 60,
      },
      JWT_SECRET,
      { expiresIn: -10 }
    );

    const res = await request(app)
      .post('/auth/refresh')
      .set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'invalid_token' });
  });
});

describe('POST /auth/logout', () => {
  it('returns 204 and clears site data', async () => {
    const res = await request(app).post('/auth/logout');

    expect(res.status).toBe(204);
    expect(res.headers['clear-site-data']).toBeTruthy();
  });
});
