import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  DEPARTMENTS,
  FEEDBACK_QUESTIONS,
  RATING_OPTIONS,
  RATING_SCORES,
  YEARS_OF_STUDY,
  type AdminSessionUser,
  type DepartmentSummary,
  type FeedbackAnalytics,
  type FeedbackAnswers,
  type FeedbackSubmission,
  type QuestionKey,
  type QuestionSummary,
  type RatingOption,
  type StudentSessionUser,
  type YearOfStudy,
  type YearSummary,
} from '../shared/feedbackConfig.ts';

interface StoredStudent {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  department: string;
  yearOfStudy: YearOfStudy;
  createdAt: string;
}

interface StoredAdmin {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'Placement Officer' | 'Coordinator';
}

interface DatabaseSchema {
  students: StoredStudent[];
  admins: StoredAdmin[];
  feedback: FeedbackSubmission[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'placement_feedback.json');
const TOKEN_SECRET = process.env.SESSION_SECRET || 'placement-feedback-session-secret-2026';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export interface AuthTokenPayload {
  sub: string;
  email: string;
  type: 'student' | 'admin';
  exp: number;
}

export function signToken(payload: Omit<AuthTokenPayload, 'exp'>): string {
  const fullPayload: AuthTokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function computeAverageScore(answers: FeedbackAnswers): number {
  const keys = Object.keys(answers) as QuestionKey[];
  const sum = keys.reduce((acc, key) => acc + RATING_SCORES[answers[key]], 0);
  return Number((sum / keys.length).toFixed(2));
}

function createInitialData(): DatabaseSchema {
  const studentPassword = hashPassword('Student@123');
  const adminPassword = hashPassword('Admin@123');

  const students: StoredStudent[] = [
    {
      id: 'stu_001',
      name: 'Rohan Verma',
      email: 'rohan.verma@college.edu',
      passwordHash: studentPassword,
      department: 'Computer Science & Engineering',
      yearOfStudy: 'Final Year',
      createdAt: '2026-11-10T09:00:00.000Z',
    },
    {
      id: 'stu_002',
      name: 'Priya Nair',
      email: 'priya.nair@college.edu',
      passwordHash: studentPassword,
      department: 'Information Technology',
      yearOfStudy: 'Third Year',
      createdAt: '2026-11-10T09:05:00.000Z',
    },
    {
      id: 'stu_003',
      name: 'Arjun Mehta',
      email: 'arjun.mehta@college.edu',
      passwordHash: studentPassword,
      department: 'Computer Science & Engineering',
      yearOfStudy: 'Final Year',
      createdAt: '2026-11-10T09:10:00.000Z',
    },
  ];

  const admins: StoredAdmin[] = [
    {
      id: 'adm_001',
      name: 'Dr. Kavita Iyer',
      email: 'admin@college.edu',
      passwordHash: adminPassword,
      role: 'Placement Officer',
    },
  ];

  const rawSamples: Array<{
    id: string;
    studentName: string;
    yearOfStudy: YearOfStudy;
    department: string;
    email: string;
    answers: FeedbackAnswers;
    suggestions: string;
    submittedAt: string;
  }> = [
    {
      id: 'fb_101',
      studentName: 'Arjun Mehta',
      yearOfStudy: 'Final Year',
      department: 'Computer Science & Engineering',
      email: 'arjun.mehta@college.edu',
      answers: {
        q1_useful: 'Very Good',
        q2_trainer: 'Very Good',
        q3_aptitude: 'Good',
        q4_communication: 'Good',
        q5_technical: 'Very Good',
        q6_mock_interviews: 'Very Good',
        q7_doubts: 'Very Good',
        q8_schedule: 'Good',
        q9_overall: 'Very Good',
      },
      suggestions: 'System design and live coding mock rounds were especially valuable before campus drives.',
      submittedAt: '2026-12-10T10:15:00.000Z',
    },
    {
      id: 'fb_102',
      studentName: 'Sneha Kulkarni',
      yearOfStudy: 'Final Year',
      department: 'Information Technology',
      email: 'sneha.kulkarni@college.edu',
      answers: {
        q1_useful: 'Very Good',
        q2_trainer: 'Good',
        q3_aptitude: 'Very Good',
        q4_communication: 'Very Good',
        q5_technical: 'Good',
        q6_mock_interviews: 'Very Good',
        q7_doubts: 'Good',
        q8_schedule: 'Average',
        q9_overall: 'Very Good',
      },
      suggestions: 'Evening doubt-clearing hours would help when lab assessments run late in the afternoon.',
      submittedAt: '2026-12-11T14:30:00.000Z',
    },
    {
      id: 'fb_103',
      studentName: 'Karthik Rajan',
      yearOfStudy: 'Third Year',
      department: 'Electronics & Communication',
      email: 'karthik.rajan@college.edu',
      answers: {
        q1_useful: 'Good',
        q2_trainer: 'Very Good',
        q3_aptitude: 'Very Good',
        q4_communication: 'Average',
        q5_technical: 'Good',
        q6_mock_interviews: 'Good',
        q7_doubts: 'Good',
        q8_schedule: 'Good',
        q9_overall: 'Good',
      },
      suggestions: 'Include more embedded C and core electronics interview problems alongside quantitative aptitude.',
      submittedAt: '2026-12-12T11:20:00.000Z',
    },
    {
      id: 'fb_104',
      studentName: 'Meera Krishnan',
      yearOfStudy: 'Second Year',
      department: 'Computer Science & Engineering',
      email: 'meera.krishnan@college.edu',
      answers: {
        q1_useful: 'Very Good',
        q2_trainer: 'Very Good',
        q3_aptitude: 'Good',
        q4_communication: 'Very Good',
        q5_technical: 'Good',
        q6_mock_interviews: 'Good',
        q7_doubts: 'Very Good',
        q8_schedule: 'Very Good',
        q9_overall: 'Very Good',
      },
      suggestions: 'Great head start for second-year students; group discussion practice really boosted speaking confidence.',
      submittedAt: '2026-12-13T09:45:00.000Z',
    },
    {
      id: 'fb_105',
      studentName: 'Vikram Deshmukh',
      yearOfStudy: 'Final Year',
      department: 'Mechanical Engineering',
      email: 'vikram.deshmukh@college.edu',
      answers: {
        q1_useful: 'Good',
        q2_trainer: 'Average',
        q3_aptitude: 'Good',
        q4_communication: 'Good',
        q5_technical: 'Average',
        q6_mock_interviews: 'Good',
        q7_doubts: 'Average',
        q8_schedule: 'Bad',
        q9_overall: 'Average',
      },
      suggestions: 'Morning sessions clashed with workshop electives; dedicated technical tracks for core mechanical firms would help.',
      submittedAt: '2026-12-14T16:10:00.000Z',
    },
    {
      id: 'fb_106',
      studentName: 'Divya Menon',
      yearOfStudy: 'Third Year',
      department: 'Electrical & Electronics',
      email: 'divya.menon@college.edu',
      answers: {
        q1_useful: 'Very Good',
        q2_trainer: 'Good',
        q3_aptitude: 'Very Good',
        q4_communication: 'Good',
        q5_technical: 'Good',
        q6_mock_interviews: 'Very Good',
        q7_doubts: 'Good',
        q8_schedule: 'Good',
        q9_overall: 'Good',
      },
      suggestions: 'Timed aptitude quizzes on probability and data interpretation were very helpful for internship tests.',
      submittedAt: '2026-12-15T12:05:00.000Z',
    },
    {
      id: 'fb_107',
      studentName: 'Siddharth Joshi',
      yearOfStudy: 'Third Year',
      department: 'Civil Engineering',
      email: 'siddharth.joshi@college.edu',
      answers: {
        q1_useful: 'Good',
        q2_trainer: 'Good',
        q3_aptitude: 'Average',
        q4_communication: 'Very Good',
        q5_technical: 'Average',
        q6_mock_interviews: 'Average',
        q7_doubts: 'Good',
        q8_schedule: 'Average',
        q9_overall: 'Good',
      },
      suggestions: 'More one-on-one resume feedback sessions before pre-placement talks would make the programme stronger.',
      submittedAt: '2026-12-16T15:40:00.000Z',
    },
    {
      id: 'fb_108',
      studentName: 'Nandini Rao',
      yearOfStudy: 'Second Year',
      department: 'Information Technology',
      email: 'nandini.rao@college.edu',
      answers: {
        q1_useful: 'Very Good',
        q2_trainer: 'Very Good',
        q3_aptitude: 'Very Good',
        q4_communication: 'Very Good',
        q5_technical: 'Very Good',
        q6_mock_interviews: 'Good',
        q7_doubts: 'Very Good',
        q8_schedule: 'Good',
        q9_overall: 'Very Good',
      },
      suggestions: 'The trainer explained SQL joins and data structures step by step with practical whiteboard examples.',
      submittedAt: '2026-12-17T11:10:00.000Z',
    },
  ];

  const feedback: FeedbackSubmission[] = rawSamples.map((item) => ({
    ...item,
    averageScore: computeAverageScore(item.answers),
  }));

  return { students, admins, feedback };
}

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial = createInitialData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    const initial = createInitialData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeDb(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export function authenticateStudent(email: string, password: string): {
  user: StudentSessionUser;
  existingSubmission: FeedbackSubmission | null;
} | null {
  const db = readDb();
  const normalizedEmail = email.trim().toLowerCase();
  const student = db.students.find((s) => s.email.toLowerCase() === normalizedEmail);
  if (!student || !verifyPassword(password, student.passwordHash)) {
    return null;
  }
  const existingSubmission =
    db.feedback.find((f) => f.email.toLowerCase() === normalizedEmail) ?? null;

  return {
    user: {
      id: student.id,
      name: student.name,
      email: student.email,
      department: student.department,
      yearOfStudy: student.yearOfStudy,
      hasSubmitted: Boolean(existingSubmission),
    },
    existingSubmission,
  };
}

export function registerStudent(input: {
  name: string;
  email: string;
  password: string;
  department: string;
  yearOfStudy: YearOfStudy;
}): { ok: true; user: StudentSessionUser } | { ok: false; error: string } {
  const db = readDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (db.students.some((s) => s.email.toLowerCase() === normalizedEmail)) {
    return { ok: false, error: 'An account with this email address already exists.' };
  }
  const newStudent: StoredStudent = {
    id: `stu_${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(input.password),
    department: input.department,
    yearOfStudy: input.yearOfStudy,
    createdAt: new Date().toISOString(),
  };
  db.students.push(newStudent);
  writeDb(db);
  const existingSubmission = db.feedback.some((f) => f.email.toLowerCase() === normalizedEmail);
  return {
    ok: true,
    user: {
      id: newStudent.id,
      name: newStudent.name,
      email: newStudent.email,
      department: newStudent.department,
      yearOfStudy: newStudent.yearOfStudy,
      hasSubmitted: existingSubmission,
    },
  };
}

export function getStudentById(id: string): {
  user: StudentSessionUser;
  existingSubmission: FeedbackSubmission | null;
} | null {
  const db = readDb();
  const student = db.students.find((s) => s.id === id);
  if (!student) return null;
  const existingSubmission =
    db.feedback.find((f) => f.email.toLowerCase() === student.email.toLowerCase()) ?? null;
  return {
    user: {
      id: student.id,
      name: student.name,
      email: student.email,
      department: student.department,
      yearOfStudy: student.yearOfStudy,
      hasSubmitted: Boolean(existingSubmission),
    },
    existingSubmission,
  };
}

export function submitFeedbackRecord(input: {
  studentName: string;
  yearOfStudy: YearOfStudy;
  department: string;
  email: string;
  answers: FeedbackAnswers;
  suggestions: string;
}): { ok: true; submission: FeedbackSubmission } | { ok: false; status: number; error: string } {
  const db = readDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const duplicate = db.feedback.find((f) => f.email.toLowerCase() === normalizedEmail);
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      error: 'Feedback has already been submitted for this email address. Duplicate submissions are not permitted.',
    };
  }

  const submission: FeedbackSubmission = {
    id: `fb_${crypto.randomUUID().slice(0, 8)}`,
    studentName: input.studentName.trim(),
    yearOfStudy: input.yearOfStudy,
    department: input.department,
    email: normalizedEmail,
    answers: input.answers,
    suggestions: input.suggestions.trim(),
    averageScore: computeAverageScore(input.answers),
    submittedAt: new Date().toISOString(),
  };

  db.feedback.unshift(submission);
  writeDb(db);
  return { ok: true, submission };
}

export function authenticateAdmin(email: string, password: string): AdminSessionUser | null {
  const db = readDb();
  const normalizedEmail = email.trim().toLowerCase();
  const admin = db.admins.find((a) => a.email.toLowerCase() === normalizedEmail);
  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    return null;
  }
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
  };
}

export function getAdminById(id: string): AdminSessionUser | null {
  const db = readDb();
  const admin = db.admins.find((a) => a.id === id);
  if (!admin) return null;
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
  };
}

export function queryFeedback(filters: {
  department?: string;
  yearOfStudy?: string;
  search?: string;
}): { items: FeedbackSubmission[]; analytics: FeedbackAnalytics } {
  const db = readDb();
  let items = [...db.feedback];

  if (filters.department && filters.department !== 'ALL') {
    items = items.filter((f) => f.department === filters.department);
  }
  if (filters.yearOfStudy && filters.yearOfStudy !== 'ALL') {
    items = items.filter((f) => f.yearOfStudy === filters.yearOfStudy);
  }
  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (f) =>
        f.studentName.toLowerCase().includes(q) ||
        f.email.toLowerCase().includes(q) ||
        f.department.toLowerCase().includes(q) ||
        f.suggestions.toLowerCase().includes(q),
    );
  }

  const totalResponses = items.length;
  const totalRatingCounts: Record<RatingOption, number> = {
    'Very Good': 0,
    'Good': 0,
    'Average': 0,
    'Bad': 0,
  };

  const questionSummaries: QuestionSummary[] = FEEDBACK_QUESTIONS.map((q) => {
    const counts: Record<RatingOption, number> = {
      'Very Good': 0,
      'Good': 0,
      'Average': 0,
      'Bad': 0,
    };
    let scoreSum = 0;

    for (const item of items) {
      const rating = item.answers[q.key];
      counts[rating] += 1;
      totalRatingCounts[rating] += 1;
      scoreSum += RATING_SCORES[rating];
    }

    const positiveCount = counts['Very Good'] + counts['Good'];
    return {
      key: q.key,
      number: q.number,
      text: q.text,
      shortLabel: q.shortLabel,
      counts,
      total: totalResponses,
      averageScore: totalResponses > 0 ? Number((scoreSum / totalResponses).toFixed(2)) : 0,
      positivePercent: totalResponses > 0 ? Math.round((positiveCount / totalResponses) * 100) : 0,
    };
  });

  const totalRatingsCast = RATING_OPTIONS.reduce((acc, opt) => acc + totalRatingCounts[opt], 0);
  const totalPositiveRatings = totalRatingCounts['Very Good'] + totalRatingCounts['Good'];
  const overallPositivePercent =
    totalRatingsCast > 0 ? Math.round((totalPositiveRatings / totalRatingsCast) * 100) : 0;

  const overallAverageScore =
    totalResponses > 0
      ? Number(
          (
            items.reduce((acc, item) => acc + item.averageScore, 0) / totalResponses
          ).toFixed(2),
        )
      : 0;

  const deptSet = Array.from(new Set([...DEPARTMENTS, ...items.map((i) => i.department)]));
  const departmentSummaries: DepartmentSummary[] = deptSet
    .map((dept) => {
      const deptItems = items.filter((i) => i.department === dept);
      if (deptItems.length === 0) {
        return {
          department: dept,
          count: 0,
          averageScore: 0,
          positivePercent: 0,
        };
      }
      const avg =
        deptItems.reduce((acc, item) => acc + item.averageScore, 0) / deptItems.length;
      let pos = 0;
      let total = 0;
      for (const item of deptItems) {
        for (const q of FEEDBACK_QUESTIONS) {
          total += 1;
          if (item.answers[q.key] === 'Very Good' || item.answers[q.key] === 'Good') {
            pos += 1;
          }
        }
      }
      return {
        department: dept,
        count: deptItems.length,
        averageScore: Number(avg.toFixed(2)),
        positivePercent: total > 0 ? Math.round((pos / total) * 100) : 0,
      };
    })
    .filter((d) => d.count > 0 || !filters.department || filters.department === 'ALL');

  const yearSummaries: YearSummary[] = YEARS_OF_STUDY.map((year) => {
    const yearItems = items.filter((i) => i.yearOfStudy === year);
    const avg =
      yearItems.length > 0
        ? Number(
            (
              yearItems.reduce((acc, item) => acc + item.averageScore, 0) / yearItems.length
            ).toFixed(2),
          )
        : 0;
    return {
      yearOfStudy: year,
      count: yearItems.length,
      averageScore: avg,
    };
  });

  return {
    items,
    analytics: {
      totalResponses,
      overallAverageScore,
      overallPositivePercent,
      totalRatingCounts,
      questionSummaries,
      departmentSummaries,
      yearSummaries,
    },
  };
}

export function deleteFeedbackRecord(id: string): boolean {
  const db = readDb();
  const next = db.feedback.filter((f) => f.id !== id);
  if (next.length === db.feedback.length) return false;
  db.feedback = next;
  writeDb(db);
  return true;
}
