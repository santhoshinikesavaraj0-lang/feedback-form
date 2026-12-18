import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type {
  AdminSessionUser,
  FeedbackSubmission,
  StudentSessionUser,
} from './shared/feedbackConfig.ts';
import { StudentLoginPage } from './pages/StudentLoginPage.tsx';
import { FeedbackFormPage } from './pages/FeedbackFormPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { SourceCodePage } from './pages/SourceCodePage.tsx';

type AppPage = 'login' | 'feedback' | 'admin' | 'source';

const STUDENT_TOKEN_KEY = 'ptf_student_token';
const ADMIN_TOKEN_KEY = 'ptf_admin_token';

function getPageFromHash(): AppPage {
  const hash = window.location.hash.replace('#', '');
  if (hash === '/feedback' || hash === 'feedback') return 'feedback';
  if (hash === '/admin' || hash === 'admin') return 'admin';
  if (hash === '/source' || hash === 'source') return 'source';
  return 'login';
}

export default function App() {
  const [page, setPage] = useState<AppPage>(getPageFromHash);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [studentToken, setStudentToken] = useState<string | null>(() =>
    sessionStorage.getItem(STUDENT_TOKEN_KEY),
  );
  const [studentUser, setStudentUser] = useState<StudentSessionUser | null>(null);
  const [existingSubmission, setExistingSubmission] = useState<FeedbackSubmission | null>(null);

  const [adminToken, setAdminToken] = useState<string | null>(() =>
    sessionStorage.getItem(ADMIN_TOKEN_KEY),
  );
  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(null);

  const navigate = (target: AppPage) => {
    setPage(target);
    setMobileNavOpen(false);
    const hashMap: Record<AppPage, string> = {
      login: '#/login',
      feedback: '#/feedback',
      admin: '#/admin',
      source: '#/source',
    };
    window.location.hash = hashMap[target];
  };

  useEffect(() => {
    const onHashChange = () => setPage(getPageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Rehydrate student session
  useEffect(() => {
    if (!studentToken) {
      setStudentUser(null);
      setExistingSubmission(null);
      return;
    }
    fetch('/api/student/me', {
      headers: { Authorization: `Bearer ${studentToken}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        setStudentUser(data.user);
        setExistingSubmission(data.existingSubmission ?? null);
      })
      .catch(() => {
        sessionStorage.removeItem(STUDENT_TOKEN_KEY);
        setStudentToken(null);
        setStudentUser(null);
      });
  }, [studentToken]);

  // Rehydrate admin session
  useEffect(() => {
    if (!adminToken) {
      setAdminUser(null);
      return;
    }
    fetch('/api/admin/me', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        setAdminUser(data.admin);
      })
      .catch(() => {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        setAdminToken(null);
        setAdminUser(null);
      });
  }, [adminToken]);

  const handleStudentLoginSuccess = (
    token: string,
    user: StudentSessionUser,
    submission: FeedbackSubmission | null,
  ) => {
    sessionStorage.setItem(STUDENT_TOKEN_KEY, token);
    setStudentToken(token);
    setStudentUser(user);
    setExistingSubmission(submission);
    navigate('feedback');
  };

  const handleStudentLogout = () => {
    sessionStorage.removeItem(STUDENT_TOKEN_KEY);
    setStudentToken(null);
    setStudentUser(null);
    setExistingSubmission(null);
    navigate('login');
  };

  const handleAdminLogin = (token: string, user: AdminSessionUser) => {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    setAdminToken(token);
    setAdminUser(user);
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken(null);
    setAdminUser(null);
  };

  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'login', label: 'Student Login' },
    { id: 'feedback', label: 'Feedback Form' },
    { id: 'admin', label: 'Admin Portal' },
    { id: 'source', label: 'PHP & MySQL' },
  ];

  const handlePrimaryCta = () => {
    if (page === 'admin' && adminUser) {
      handleAdminLogout();
      return;
    }
    if (studentUser) {
      if (page === 'feedback') {
        handleStudentLogout();
      } else {
        navigate('feedback');
      }
      return;
    }
    navigate('login');
  };

  const primaryCtaLabel =
    page === 'admin' && adminUser
      ? 'Sign Out'
      : studentUser
        ? page === 'feedback'
          ? 'Sign Out'
          : 'Open Form'
        : 'Student Sign In';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 1 row, 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#/login"
            onClick={(e) => {
              e.preventDefault();
              navigate('login');
            }}
            className="text-lg font-bold tracking-tight text-blue-900 whitespace-nowrap shrink-0"
          >
            Placement Feedback
          </a>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav
            className="hidden items-center gap-7 md:flex"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = page === item.id;
              return (
                <a
                  key={item.id}
                  href={`#/${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.id);
                  }}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="hidden min-h-[38px] rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 sm:inline-flex sm:items-center"
            >
              {primaryCtaLabel}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileNavOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
              {navItems.map((item) => {
                const active = page === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`min-h-[44px] rounded-lg px-3 py-2 text-left text-sm font-medium ${
                      active ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="mt-2 min-h-[44px] rounded-lg bg-blue-700 px-4 py-2 text-center text-sm font-semibold text-white"
              >
                {primaryCtaLabel}
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {page === 'login' && (
          <StudentLoginPage
            onLoginSuccess={handleStudentLoginSuccess}
            onGoToAdmin={() => navigate('admin')}
          />
        )}

        {page === 'feedback' &&
          (studentToken && studentUser ? (
            <FeedbackFormPage
              token={studentToken}
              student={studentUser}
              existingSubmission={existingSubmission}
              onSubmitted={(submission) => {
                setExistingSubmission(submission);
                setStudentUser((prev) => (prev ? { ...prev, hasSubmitted: true } : prev));
              }}
              onLogout={handleStudentLogout}
            />
          ) : (
            <div className="mx-auto max-w-lg px-4 py-16 text-center">
              <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
                <h1 className="text-xl font-bold text-slate-900">Student Login Required</h1>
                <p className="mt-2 text-sm text-slate-600">
                  Please sign in with your student email and password before filling out the
                  placement training feedback form.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Go to Student Login
                </button>
              </div>
            </div>
          ))}

        {page === 'admin' && (
          <AdminDashboardPage
            adminToken={adminToken}
            adminUser={adminUser}
            onAdminLogin={handleAdminLogin}
            onAdminLogout={handleAdminLogout}
          />
        )}

        {page === 'source' && <SourceCodePage />}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>Training &amp; Placement Cell · Student Feedback Management System</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="hover:text-slate-900 hover:underline"
            >
              Student Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="hover:text-slate-900 hover:underline"
            >
              Admin Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('source')}
              className="hover:text-slate-900 hover:underline"
            >
              PHP &amp; MySQL Source
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
