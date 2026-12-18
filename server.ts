import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  DEPARTMENTS,
  FEEDBACK_QUESTIONS,
  RATING_OPTIONS,
  YEARS_OF_STUDY,
  type FeedbackAnswers,
  type QuestionKey,
  type RatingOption,
  type YearOfStudy,
} from './src/shared/feedbackConfig.ts';
import {
  authenticateAdmin,
  authenticateStudent,
  deleteFeedbackRecord,
  getAdminById,
  getStudentById,
  queryFeedback,
  registerStudent,
  signToken,
  submitFeedbackRecord,
  verifyToken,
  type AuthTokenPayload,
} from './src/server/store.ts';

dotenv.config();

interface AuthedRequest extends Request {
  auth?: AuthTokenPayload;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireAuth(expectedType: 'student' | 'admin') {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    const payload = verifyToken(token);
    if (!payload || payload.type !== expectedType) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }
    req.auth = payload;
    next();
  };
}

function isValidRating(value: unknown): value is RatingOption {
  return typeof value === 'string' && (RATING_OPTIONS as readonly string[]).includes(value);
}

function isValidYear(value: unknown): value is YearOfStudy {
  return typeof value === 'string' && (YEARS_OF_STUDY as readonly string[]).includes(value);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  // Student Login
  app.post('/api/student/login', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 4) {
      res.status(400).json({ error: 'Please enter your password.' });
      return;
    }

    const result = authenticateStudent(email, password);
    if (!result) {
      res.status(401).json({ error: 'Invalid email address or password.' });
      return;
    }

    const token = signToken({
      sub: result.user.id,
      email: result.user.email,
      type: 'student',
    });

    res.json({
      token,
      user: result.user,
      existingSubmission: result.existingSubmission,
    });
  });

  // Student Registration
  app.post('/api/student/register', (req: Request, res: Response) => {
    const { name, email, password, department, yearOfStudy } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid college email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (typeof department !== 'string' || !(DEPARTMENTS as readonly string[]).includes(department)) {
      res.status(400).json({ error: 'Please select a valid department.' });
      return;
    }
    if (!isValidYear(yearOfStudy)) {
      res.status(400).json({ error: 'Please select your year of study.' });
      return;
    }

    const created = registerStudent({
      name,
      email,
      password,
      department,
      yearOfStudy,
    });

    if (!created.ok) {
      res.status(409).json({ error: created.error });
      return;
    }

    const token = signToken({
      sub: created.user.id,
      email: created.user.email,
      type: 'student',
    });

    res.status(201).json({
      token,
      user: created.user,
      existingSubmission: null,
    });
  });

  // Current student session
  app.get('/api/student/me', requireAuth('student'), (req: AuthedRequest, res: Response) => {
    const found = getStudentById(req.auth!.sub);
    if (!found) {
      res.status(401).json({ error: 'Student account not found.' });
      return;
    }
    res.json({
      user: found.user,
      existingSubmission: found.existingSubmission,
    });
  });

  // Submit student feedback
  app.post('/api/feedback', requireAuth('student'), (req: AuthedRequest, res: Response) => {
    const found = getStudentById(req.auth!.sub);
    if (!found) {
      res.status(401).json({ error: 'Student session not found.' });
      return;
    }

    const { studentName, yearOfStudy, department, email, answers, suggestions } = req.body ?? {};

    if (typeof studentName !== 'string' || studentName.trim().length < 2) {
      res.status(400).json({ error: 'Student Name is required.' });
      return;
    }
    if (!isValidYear(yearOfStudy)) {
      res.status(400).json({ error: 'Please select a valid Year of Study.' });
      return;
    }
    if (typeof department !== 'string' || !(DEPARTMENTS as readonly string[]).includes(department)) {
      res.status(400).json({ error: 'Please select a valid Department.' });
      return;
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'A valid Email Address is required.' });
      return;
    }

    // Bind email to authenticated student to prevent spoofing duplicate checks
    if (email.trim().toLowerCase() !== found.user.email.toLowerCase()) {
      res.status(403).json({
        error: 'Submitted email must match your logged-in student email address.',
      });
      return;
    }

    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Please answer all 9 feedback questions.' });
      return;
    }

    const validatedAnswers = {} as FeedbackAnswers;
    for (const q of FEEDBACK_QUESTIONS) {
      const val = (answers as Record<string, unknown>)[q.key];
      if (!isValidRating(val)) {
        res.status(400).json({
          error: `Please select a rating for Question ${q.number}: "${q.text}"`,
          questionKey: q.key as QuestionKey,
        });
        return;
      }
      validatedAnswers[q.key] = val;
    }

    const cleanSuggestions = typeof suggestions === 'string' ? suggestions.slice(0, 1500) : '';

    const result = submitFeedbackRecord({
      studentName,
      yearOfStudy,
      department,
      email: found.user.email,
      answers: validatedAnswers,
      suggestions: cleanSuggestions,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.status(201).json({
      message: 'Your placement training feedback has been recorded successfully.',
      submission: result.submission,
    });
  });

  // Admin Login
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid admin email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 4) {
      res.status(400).json({ error: 'Please enter the admin password.' });
      return;
    }

    const admin = authenticateAdmin(email, password);
    if (!admin) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signToken({
      sub: admin.id,
      email: admin.email,
      type: 'admin',
    });

    res.json({ token, admin });
  });

  app.get('/api/admin/me', requireAuth('admin'), (req: AuthedRequest, res: Response) => {
    const admin = getAdminById(req.auth!.sub);
    if (!admin) {
      res.status(401).json({ error: 'Admin account not found.' });
      return;
    }
    res.json({ admin });
  });

  // Admin Feedback Query & Analytics
  app.get('/api/admin/feedback', requireAuth('admin'), (req: AuthedRequest, res: Response) => {
    const department = typeof req.query.department === 'string' ? req.query.department : 'ALL';
    const yearOfStudy = typeof req.query.yearOfStudy === 'string' ? req.query.yearOfStudy : 'ALL';
    const search = typeof req.query.search === 'string' ? req.query.search : '';

    const data = queryFeedback({ department, yearOfStudy, search });
    res.json(data);
  });

  // Admin Delete Feedback Entry (allows resetting a student's submission if needed)
  app.delete('/api/admin/feedback/:id', requireAuth('admin'), (req: AuthedRequest, res: Response) => {
    const { id } = req.params;
    const deleted = deleteFeedbackRecord(id);
    if (!deleted) {
      res.status(404).json({ error: 'Feedback record not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Expose PHP + MySQL reference source bundle
  app.get('/api/source-files', (_req: Request, res: Response) => {
    const sourceDir = path.resolve(process.cwd(), 'php-mysql-source');
    if (!fs.existsSync(sourceDir)) {
      res.json({ files: [] });
      return;
    }
    const filenames = fs.readdirSync(sourceDir).sort();
    const files = filenames
      .filter((name) => !name.startsWith('.'))
      .map((name) => ({
        name,
        content: fs.readFileSync(path.join(sourceDir, name), 'utf8'),
      }));
    res.json({ files });
  });

  // Vite integration in dev vs static dist in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
