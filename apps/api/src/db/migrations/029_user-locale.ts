import type { MigrationBuilder } from 'node-pg-migrate';

/**
 * Adds the writer's interface language. Null means "follow the browser".
 *
 * The check covers the format of a language tag, not a list of languages, so
 * supporting a new one needs no migration.
 *
 * Forward-only.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.addColumn('users', { locale: { type: 'text' } });
  pgm.addConstraint('users', 'users_locale_check', {
    check: `locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8}){0,3}$'`,
  });

  // SECURITY INVOKER, unlike the older functions: it needs nothing the caller
  // doesn't have, so users_update_own stays in force.
  pgm.sql(`
    CREATE FUNCTION set_locale(new_locale text)
    RETURNS users AS $$
    DECLARE
      uid uuid;
      usr users;
    BEGIN
      uid := nullif(current_setting('app.current_user_id', true), '')::uuid;
      IF uid IS NULL THEN
        RAISE EXCEPTION 'not authenticated';
      END IF;

      UPDATE users
         SET locale = new_locale, updated_at = now()
       WHERE id = uid
       RETURNING * INTO usr;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'user not found';
      END IF;

      RETURN usr;
    END;
    $$ LANGUAGE plpgsql VOLATILE SECURITY INVOKER
       SET search_path = pg_catalog, public;
  `);
}
