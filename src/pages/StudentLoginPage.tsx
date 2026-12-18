import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, UserPlus, LogIn, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  DEPARTMENTS,
  YEARS_OF_STUDY,
  type FeedbackSubmission,
  type StudentSessionUser,
  type YearOfStudy,
} from '../shared/feedbackConfig.ts';

interface StudentLoginPageProps {
  onLoginSuccess: (
    token: string,
    user: StudentSessionUser,
    existingSubmission: FeedbackSubmission | null,
  ) => void;
  onGoToAdmin: () => void;
}

export function StudentLoginPage({ onLoginSuccess, onGoToAdmin }: StudentLoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields
  const [name, setName] = useState('');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [yearOfStudy, setYearOfStudy] = useState<YearOfStudy>('Final Year');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fillDemoStudent = (demoEmail: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('Student@123');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid college email address.');
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setError('Please enter your password.');
        return;
      }
    } else {
      if (name.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/student/login' : '/api/student/register';
      const payload =
        mode === 'login'
          ? { email: trimmedEmail, password }
          : { name: name.trim(), email: trimmedEmail, password, department, yearOfStudy };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Authentication failed. Please check your details.');
        return;
      }

      onLoginSuccess(data.token, data.user, data.existingSubmission ?? null);
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left Institutional Overview */}
        <div className="lg:col-span-6 lg:pt-4">
          <p className="text-xs font-semibold tracking-wide text-blue-700">
            Training &amp; Placement Cell · Academic Year 2026–27
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Student Feedback Form for Placement Training
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
            Share structured feedback on aptitude preparation, communication modules, technical
            sessions, and mock interviews. Your responses help the placement cell refine trainer
            delivery and schedule planning for upcoming campus recruitment drives.
          </p>

          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="text-sm font-semibold text-slate-900">Evaluation Scope</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                <span>Nine structured training metrics rated from Very Good to Bad</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                <span>Department and year-of-study classification for cohort analysis</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                <span>One verified submission per student email to prevent duplicate entries</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Quick Test Accounts</h3>
              <span className="text-xs text-slate-500">Password: Student@123</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemoStudent('rohan.verma@college.edu')}
                className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <span className="text-xs font-semibold text-slate-900">Rohan Verma</span>
                <span className="mt-0.5 font-mono text-xs text-slate-600">
                  rohan.verma@college.edu
                </span>
                <span className="mt-1 text-xs text-blue-700">New submission ready</span>
              </button>

              <button
                type="button"
                onClick={() => fillDemoStudent('arjun.mehta@college.edu')}
                className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <span className="text-xs font-semibold text-slate-900">Arjun Mehta</span>
                <span className="mt-0.5 font-mono text-xs text-slate-600">
                  arjun.mehta@college.edu
                </span>
                <span className="mt-1 text-xs text-slate-600">Already submitted (duplicate test)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Login / Registration Card */}
        <div className="lg:col-span-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {mode === 'login' ? 'Student Login' : 'Student Registration'}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {mode === 'login'
                    ? 'Sign in with your college email to access the feedback form.'
                    : 'Register your student account to submit placement feedback.'}
                </p>
              </div>
            </div>

            {/* Segmented Mode Switch */}
            <div
              className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[40px] rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Existing Student
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`min-h-[40px] rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                New Registration
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {mode === 'register' && (
                <>
                  <div>
                    <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
                      Student Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="reg-year" className="block text-sm font-medium text-slate-700">
                        Year of Study <span className="text-red-600">*</span>
                      </label>
                      <select
                        id="reg-year"
                        value={yearOfStudy}
                        onChange={(e) => setYearOfStudy(e.target.value as YearOfStudy)}
                        className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                      >
                        {YEARS_OF_STUDY.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="reg-dept" className="block text-sm font-medium text-slate-700">
                        Department <span className="text-red-600">*</span>
                      </label>
                      <select
                        id="reg-dept"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="student-email" className="block text-sm font-medium text-slate-700">
                  Email Address <span className="text-red-600">*</span>
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="student-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="student-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password <span className="text-red-600">*</span>
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="student-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 6 characters'}
                    className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {mode === 'login' ? (
                  <>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>{submitting ? 'Verifying Credentials...' : 'Login to Feedback Form'}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>{submitting ? 'Creating Account...' : 'Create Account & Continue'}</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500">
              <span>Placement Cell Coordinator?</span>
              <button
                type="button"
                onClick={onGoToAdmin}
                className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
              >
                Go to Admin Login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
