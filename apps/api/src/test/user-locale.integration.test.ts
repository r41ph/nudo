import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { getTestPool } from './db.js';
import { graphql } from './graphql.js';
import { createUser, type SeededUser } from './seed.js';
import { TEST_APP_OPTIONS } from './test.constants.js';

const app = createApp(TEST_APP_OPTIONS);

const SET_LOCALE = `
  mutation ($locale: String) {
    setLocale(input: { newLocale: $locale }) {
      user {
        id
        locale
      }
    }
  }
`;

interface SetLocaleData {
  setLocale: { user: { id: string; locale: string | null } } | null;
}

function setLocale(locale: string | null, token?: string) {
  return graphql<SetLocaleData>(SET_LOCALE, { locale }, token);
}

async function storeLocale(user: SeededUser, locale: string) {
  await getTestPool().query('UPDATE users SET locale = $1 WHERE id = $2', [
    locale,
    user.id,
  ]);
}

async function storedLocale(user: SeededUser) {
  const { rows } = await getTestPool().query<{ locale: string | null }>(
    'SELECT locale FROM users WHERE id = $1',
    [user.id]
  );
  return rows[0].locale;
}

let user: SeededUser;

beforeEach(async () => {
  user = await createUser();
});

describe('set_locale', () => {
  it('saves the language', async () => {
    const res = await setLocale('es-ES', user.token);

    expect(res.errors).toBeUndefined();
    expect(res.data?.setLocale?.user).toEqual({ id: user.id, locale: 'es-ES' });
    expect(await storedLocale(user)).toBe('es-ES');
  });

  it('accepts a language nudo does not support yet', async () => {
    const res = await setLocale('zh-Hant-TW', user.token);

    expect(res.errors).toBeUndefined();
    expect(await storedLocale(user)).toBe('zh-Hant-TW');
  });

  it('clears the language with null', async () => {
    await storeLocale(user, 'es-ES');

    const res = await setLocale(null, user.token);

    expect(res.errors).toBeUndefined();
    expect(res.data?.setLocale?.user.locale).toBeNull();
    expect(await storedLocale(user)).toBeNull();
  });

  it.each(['', 'Spanish', 'es_ES', 'es-', 'es-ES\n', `es${'-abcd'.repeat(9)}`])(
    'rejects %j',
    async (locale) => {
      await storeLocale(user, 'es-ES');

      const res = await setLocale(locale, user.token);

      expect(res.errors?.[0].message).toContain('users_locale_check');
      expect(await storedLocale(user)).toBe('es-ES');
    }
  );

  it('fails and changes nothing when nobody is signed in', async () => {
    await storeLocale(user, 'es-ES');

    const res = await setLocale('en-GB');

    expect(res.errors?.[0].message).toBe('not authenticated');
    expect(await storedLocale(user)).toBe('es-ES');
  });
});

describe('RLS: users.locale', () => {
  let other: SeededUser;

  beforeEach(async () => {
    other = await createUser();
    await storeLocale(user, 'es-ES');
  });

  it('user B cannot read user A locale', async () => {
    const res = await graphql<{ userById: { locale: string } | null }>(
      `
        query ($id: UUID!) {
          userById(id: $id) {
            locale
          }
        }
      `,
      { id: user.id },
      other.token
    );

    expect(res.errors).toBeUndefined();
    expect(res.data?.userById).toBeNull();
  });

  it('user B only changes their own locale', async () => {
    await setLocale('en-GB', other.token);

    expect(await storedLocale(other)).toBe('en-GB');
    expect(await storedLocale(user)).toBe('es-ES');
  });

  // No mutation takes a user id, so only SQL run as the visitor role can show
  // that the policy, and not just set_locale's WHERE, protects the row.
  it('the policy stops user B from updating user A row', async () => {
    const client = await getTestPool().connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE nudo_visitor');
      await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [
        other.id,
      ]);
      const { rowCount } = await client.query(
        `UPDATE users SET locale = 'en-GB' WHERE id = $1`,
        [user.id]
      );
      expect(rowCount).toBe(0);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });
});

describe('locale in the auth responses', () => {
  it('is null after registering', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'locale@test.local', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.user.locale).toBeNull();
  });

  it.each(['es-ES', null])('is %s after logging in', async (locale) => {
    if (locale) await storeLocale(user, locale);

    const res = await request(app)
      .post('/auth/login')
      .send({ email: user.email, password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.user.locale).toBe(locale);
  });
});
