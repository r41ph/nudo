import type { MigrationBuilder } from 'node-pg-migrate';

/**
 * `create_project` and `start_plot` take the names of what they create, so the
 * web app can send them in the interface language.
 *
 * Dropped, not replaced: new arguments would add an overload next to the old
 * function, which would keep the English names.
 *
 * Forward-only.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    DROP FUNCTION create_project(text);
    CREATE FUNCTION create_project(
      project_title text,
      chapter_title text,
      document_title text
    )
    RETURNS projects AS $$
    DECLARE
      proj projects;
      chapter_id uuid;
      uid uuid;
    BEGIN
      uid := nullif(current_setting('app.current_user_id', true), '')::uuid;
      IF uid IS NULL THEN
        RAISE EXCEPTION 'not authenticated';
      END IF;

      INSERT INTO projects (user_id, title)
        VALUES (uid, trim(project_title))
        RETURNING * INTO proj;

      INSERT INTO documents (user_id, project_id, parent_id, kind, title, position)
        VALUES (uid, proj.id, NULL, 'folder', chapter_title, 0)
        RETURNING id INTO chapter_id;

      INSERT INTO documents (user_id, project_id, parent_id, kind, title, position)
        VALUES (uid, proj.id, chapter_id, 'document', document_title, 0);

      RETURN proj;
    END;
    $$ LANGUAGE plpgsql VOLATILE SECURITY DEFINER
       SET search_path = pg_catalog, public;
  `);

  // The row lock is from 025: two quick calls can't create two starter plots.
  pgm.sql(`
    DROP FUNCTION start_plot(uuid);
    CREATE FUNCTION start_plot(
      plot_project_id uuid,
      plotline_name text,
      beat_names text[]
    )
    RETURNS void AS $$
    DECLARE
      uid uuid;
    BEGIN
      uid := nullif(current_setting('app.current_user_id', true), '')::uuid;

      PERFORM 1 FROM projects
        WHERE id = plot_project_id AND user_id = uid
        FOR UPDATE;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'project not found';
      END IF;

      IF coalesce(cardinality(beat_names), 0) = 0 THEN
        RAISE EXCEPTION 'beat_names must not be empty';
      END IF;

      IF EXISTS (SELECT 1 FROM plotlines WHERE project_id = plot_project_id)
         OR EXISTS (SELECT 1 FROM plot_beats WHERE project_id = plot_project_id)
      THEN
        RETURN;
      END IF;

      INSERT INTO plotlines (user_id, project_id, name, color, position)
        VALUES (uid, plot_project_id, plotline_name, 'color1', 0);

      INSERT INTO plot_beats (user_id, project_id, name, position)
        SELECT uid, plot_project_id, b.name, b.ord - 1
          FROM unnest(beat_names) WITH ORDINALITY AS b(name, ord);
    END;
    $$ LANGUAGE plpgsql VOLATILE SECURITY DEFINER
       SET search_path = pg_catalog, public;
  `);
}
