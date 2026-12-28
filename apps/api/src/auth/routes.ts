import { Router, type Router as RouterType } from 'express';
import type { Request, Response } from 'express';
import { pool } from '../config/db.js';
import {
  hashPassword,
  comparePassword,
  refreshToken,
  signToken,
  verifyToken,
} from './utils.js';
import { API_ERROR } from '../constants/errors.constants.js';
import {
  DEFAULT_STARTER_LOCALE,
  isStarterLocale,
  starterContent,
} from '../constants/starter-content.js';

export const authRouter: RouterType = Router();

authRouter.post('/register', async (req: Request, res: Response) => {
  const {
    email,
    password,
    displayName,
    locale = DEFAULT_STARTER_LOCALE,
  } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: API_ERROR.MISSING_CREDENTIALS });
    return;
  }

  // Only picks the starter content. users.locale stays null, because the user
  // hasn't chosen a language yet.
  if (!isStarterLocale(locale)) {
    res.status(400).json({ error: API_ERROR.UNSUPPORTED_LOCALE });
    return;
  }

  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [
      email,
    ]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: API_ERROR.EMAIL_TAKEN });
      return;
    }

    const passwordHash = await hashPassword(password);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, $2, $3) RETURNING id, email, display_name, locale`,
      [email, passwordHash, displayName || null]
    );
    const user = result.rows[0];
    const token = signToken({ userId: user.id, email: user.email });

    // Most books have no "parts", so the seed is one chapter holding the
    // welcome section.
    const starter = starterContent(locale);
    const seed = await pool.connect();
    try {
      await seed.query('BEGIN');
      const project = await seed.query(
        `INSERT INTO projects (user_id, title) VALUES ($1, $2) RETURNING id`,
        [user.id, starter.projectTitle]
      );
      const projectId = project.rows[0].id;
      const chapter = await seed.query(
        `INSERT INTO documents (user_id, project_id, parent_id, kind, status, title, content, plain_text, word_count, position)
         VALUES ($1, $2, NULL, 'folder', 'drafting', $3, '[]'::jsonb, '', 0, 0)
         RETURNING id`,
        [user.id, projectId, starter.chapterTitle]
      );
      await seed.query(
        `INSERT INTO documents (user_id, project_id, parent_id, kind, title, content, plain_text, word_count, position)
         VALUES ($1, $2, $3, 'document', $4, $5::jsonb, $6, $7, 0)`,
        [
          user.id,
          projectId,
          chapter.rows[0].id,
          starter.documentTitle,
          JSON.stringify(starter.content),
          starter.plainText,
          starter.wordCount,
        ]
      );
      await seed.query('COMMIT');
    } catch (seedErr) {
      await seed.query('ROLLBACK');
      throw seedErr;
    } finally {
      seed.release();
    }
    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        locale: user.locale,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: API_ERROR.INTERNAL_ERROR });
  }
});

authRouter.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: API_ERROR.MISSING_CREDENTIALS });
    return;
  }

  try {
    const result = await pool.query(
      'SELECT id, email, password_hash, display_name, locale FROM users WHERE email = $1',
      [email]
    );
    if (result.rows.length === 0) {
      res.status(401).json({ error: API_ERROR.INVALID_CREDENTIALS });
      return;
    }

    const user = result.rows[0];
    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: API_ERROR.INVALID_CREDENTIALS });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        locale: user.locale,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: API_ERROR.INTERNAL_ERROR });
  }
});

authRouter.post('/logout', (_req: Request, res: Response) => {
  res.setHeader('Clear-Site-Data', '"cache", "storage"');
  res.status(204).end();
});

authRouter.post('/refresh', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: API_ERROR.MISSING_TOKEN });
    return;
  }

  const decoded = verifyToken(authHeader.slice(7));
  if (!decoded || decoded.authTime === undefined) {
    res.status(401).json({ error: API_ERROR.INVALID_TOKEN });
    return;
  }

  res.json({
    token: refreshToken({ ...decoded, authTime: decoded.authTime }),
  });
});
