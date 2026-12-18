import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEPARTMENTS,
  FEEDBACK_QUESTIONS,
  YEARS_OF_STUDY,
  type AdminSessionUser,
  type FeedbackAnalytics,
  type FeedbackSubmission,
} from '../shared/feedbackConfig.ts';
import {
  DepartmentScoreChart,
  OverallDistributionChart,
  QuestionBreakdownChart,
} from '../components/AdminCharts.tsx';

interface AdminDashboardPageProps {
  adminToken: string | null;
  adminUser: AdminSessionUser | null;
  onAdminLogin: (token: string, user: AdminSessionUser) => void;
  onAdminLogout: () => void;
}

export function AdminDashboardPage({
  adminToken,
  adminUser,
  onAdminLogin,
  onAdminLogout,
}: AdminDashboardPageProps) {
  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard filters & data
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [items, setItems] = useState<FeedbackSubmission[]>([]);
  const [analytics, setAnalytics] = useState<FeedbackAnalytics | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<FeedbackSubmission | null>(null);

  const fetchFeedback = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams({
        department: departmentFilter,
        yearOfStudy: yearFilter,
        search: searchQuery,
      });
      const res = await fetch(`/api/admin/feedback?${params.toString()}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onAdminLogout();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setFetchError(data.error || 'Failed to load feedback analytics.');
        return;
      }
      setItems(data.items);
      setAnalytics(data.analytics);
    } catch {
      setFetchError('Network error while loading dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [adminToken, departmentFilter, yearFilter, searchQuery, onAdminLogout]);

  useEffect(() => {
    if (adminToken) {
      fetchFeedback();
    }
  }, [adminToken, fetchFeedback]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!email.trim() || !password) {
      setLoginError('Please enter both admin email and password.');
      return;
    }

    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Invalid administrator credentials.');
        return;
      }
      onAdminLogin(data.token, data.admin);
    } catch {
      setLoginError('Unable to reach the server. Please try again.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/feedback/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        if (selectedSubmission?.id === id) {
          setSelectedSubmission(null);
        }
        fetchFeedback();
      }
    } catch {
      setFetchError('Failed to remove record.');
    }
  };

  const handleExportCsv = () => {
    if (items.length === 0) return;
    const headers = [
      'Student Name',
      'Email',
      'Department',
      'Year of Study',
      ...FEEDBACK_QUESTIONS.map((q) => `Q${q.number}: ${q.shortLabel}`),
      'Average Score',
      'Suggestions',
      'Submitted At',
    ];
    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const rows = items.map((item) => [
      escapeCsv(item.studentName),
      escapeCsv(item.email),
      escapeCsv(item.department),
      escapeCsv(item.yearOfStudy),
      ...FEEDBACK_QUESTIONS.map((q) => escapeCsv(item.answers[q.key])),
      escapeCsv(item.averageScore.toFixed(2)),
      escapeCsv(item.suggestions),
      escapeCsv(item.submittedAt),
    ]);
    const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `placement-training-feedback-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Admin Login View
  if (!adminToken || !adminUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Admin Dashboard Login</h1>
              <p className="text-xs text-slate-500">Training &amp; Placement Cell Portal</p>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800">Demo Admin Credentials</span>
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@college.edu');
                  setPassword('Admin@123');
                  setLoginError(null);
                }}
                className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
              >
                Autofill
              </button>
            </div>
            <p className="mt-1 font-mono text-slate-700">
              admin@college.edu · Admin@123
            </p>
          </div>

          {loginError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700">
                Administrator Email
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@college.edu"
                  className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="min-h-[44px] w-full rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60"
            >
              {loginLoading ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const topQuestion =
    analytics && analytics.questionSummaries.length > 0
      ? [...analytics.questionSummaries].sort((a, b) => b.averageScore - a.averageScore)[0]
      : null;

  const hasFilters = departmentFilter !== 'ALL' || yearFilter !== 'ALL' || searchQuery.trim() !== '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Admin Analytics · {adminUser.name} · {adminUser.role}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Placement Training Feedback Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={items.length === 0}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onAdminLogout}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Admin Sign Out</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <label htmlFor="filter-dept" className="block text-xs font-medium text-slate-600">
            Department
          </label>
          <select
            id="filter-dept"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="filter-year" className="block text-xs font-medium text-slate-600">
            Year of Study
          </label>
          <select
            id="filter-year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">All Years</option>
            {YEARS_OF_STUDY.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-4">
          <label htmlFor="filter-search" className="block text-xs font-medium text-slate-600">
            Search Student or Comment
          </label>
          <div className="relative mt-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="filter-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Name, email, or suggestion..."
              className="block w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-end lg:col-span-1">
          <button
            type="button"
            disabled={!hasFilters}
            onClick={() => {
              setDepartmentFilter('ALL');
              setYearFilter('ALL');
              setSearchQuery('');
            }}
            className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
            title="Reset all filters"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {fetchError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{fetchError}</span>
        </div>
      )}

      {/* 4-Column KPI Summary Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Submissions</p>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {loading && !analytics ? '—' : (analytics?.totalResponses ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hasFilters ? 'Matching active filters' : 'Verified student responses'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Positive Satisfaction</p>
          <p className="mt-2 font-mono text-3xl font-bold text-blue-700 tabular-nums">
            {analytics ? `${analytics.overallPositivePercent}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Very Good + Good responses</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Mean Rating Score</p>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
            {analytics ? analytics.overallAverageScore.toFixed(2) : '—'}
            <span className="text-base font-normal text-slate-400"> / 4.00</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Across all 9 questions</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Highest Rated Area</p>
          <p className="mt-2 truncate text-lg font-bold text-slate-900">
            {topQuestion && analytics && analytics.totalResponses > 0
              ? topQuestion.shortLabel
              : '—'}
          </p>
          <p className="mt-1 font-mono text-xs text-blue-700 tabular-nums">
            {topQuestion && analytics && analytics.totalResponses > 0
              ? `${topQuestion.averageScore.toFixed(2)} avg · ${topQuestion.positivePercent}% positive`
              : 'No data'}
          </p>
        </div>
      </div>

      {/* Charts */}
      {analytics && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <OverallDistributionChart analytics={analytics} />
            <DepartmentScoreChart departments={analytics.departmentSummaries} />
          </div>
          <QuestionBreakdownChart questions={analytics.questionSummaries} />
        </div>
      )}

      {/* Feedback Records Table */}
      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">All Student Feedback Records</h2>
            <p className="text-xs text-slate-500">
              Showing {items.length} {items.length === 1 ? 'submission' : 'submissions'}
            </p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No student feedback records match your selected filters.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setDepartmentFilter('ALL');
                  setYearFilter('ALL');
                  setSearchQuery('');
                }}
                className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Student</th>
                  <th className="px-4 py-3">Department &amp; Year</th>
                  <th className="px-4 py-3">Overall Training</th>
                  <th className="px-4 py-3 text-right">Mean Score</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((item) => {
                  const overall = item.answers.q9_overall;
                  const formattedDate = new Date(item.submittedAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-slate-900">{item.studentName}</p>
                        <p className="font-mono text-xs text-slate-500">{item.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-slate-800">{item.department}</p>
                        <p className="text-xs text-slate-500">{item.yearOfStudy}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`text-xs font-semibold ${
                            overall === 'Very Good'
                              ? 'text-blue-700'
                              : overall === 'Good'
                                ? 'text-emerald-700'
                                : overall === 'Average'
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                          }`}
                        >
                          {overall}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {item.averageScore.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formattedDate}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedSubmission(item)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-400 hover:text-blue-700"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(item.id)}
                            aria-label={`Delete feedback from ${item.studentName}`}
                            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Feedback Detail Modal */}
      {selectedSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h3 id="detail-modal-title" className="text-lg font-bold text-slate-900">
                  {selectedSubmission.studentName}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedSubmission.yearOfStudy} · {selectedSubmission.department} ·{' '}
                  <span className="font-mono">{selectedSubmission.email}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                aria-label="Close detail dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200">
              {FEEDBACK_QUESTIONS.map((q) => {
                const ans = selectedSubmission.answers[q.key];
                return (
                  <div
                    key={q.key}
                    className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm"
                  >
                    <span className="text-slate-700">
                      <span className="mr-1.5 font-mono text-xs text-slate-400">
                        Q{q.number}.
                      </span>
                      {q.text}
                    </span>
                    <span
                      className={`shrink-0 font-semibold whitespace-nowrap ${
                        ans === 'Very Good'
                          ? 'text-blue-700'
                          : ans === 'Good'
                            ? 'text-emerald-700'
                            : ans === 'Average'
                              ? 'text-amber-700'
                              : 'text-red-700'
                      }`}
                    >
                      {ans}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-5">
              <h4 className="text-xs font-semibold text-slate-700">Suggestions &amp; Comments</h4>
              <p className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                {selectedSubmission.suggestions || 'No suggestions entered.'}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
              <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                Mean Score: {selectedSubmission.averageScore.toFixed(2)} / 4.00
              </span>
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
