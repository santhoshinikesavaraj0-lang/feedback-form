import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardCheck, LogOut, Send } from 'lucide-react';
import {
  DEPARTMENTS,
  FEEDBACK_QUESTIONS,
  RATING_OPTIONS,
  YEARS_OF_STUDY,
  type FeedbackAnswers,
  type FeedbackSubmission,
  type QuestionKey,
  type RatingOption,
  type StudentSessionUser,
  type YearOfStudy,
} from '../shared/feedbackConfig.ts';

interface FeedbackFormPageProps {
  token: string;
  student: StudentSessionUser;
  existingSubmission: FeedbackSubmission | null;
  onSubmitted: (submission: FeedbackSubmission) => void;
  onLogout: () => void;
}

export function FeedbackFormPage({
  token,
  student,
  existingSubmission,
  onSubmitted,
  onLogout,
}: FeedbackFormPageProps) {
  const [studentName, setStudentName] = useState(student.name);
  const [yearOfStudy, setYearOfStudy] = useState<YearOfStudy>(student.yearOfStudy);
  const [department, setDepartment] = useState(student.department);
  const [answers, setAnswers] = useState<Partial<FeedbackAnswers>>({});
  const [suggestions, setSuggestions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missingKeys, setMissingKeys] = useState<QuestionKey[]>([]);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const answeredCount = useMemo(
    () => FEEDBACK_QUESTIONS.filter((q) => Boolean(answers[q.key])).length,
    [answers],
  );

  const handleSelectAnswer = (key: QuestionKey, option: RatingOption) => {
    setAnswers((prev) => ({ ...prev, [key]: option }));
    setMissingKeys((prev) => prev.filter((k) => k !== key));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (studentName.trim().length < 2) {
      setError('Please enter your full student name.');
      return;
    }

    const unanswered = FEEDBACK_QUESTIONS.filter((q) => !answers[q.key]).map((q) => q.key);
    if (unanswered.length > 0) {
      setMissingKeys(unanswered);
      setError(
        `Please answer all 9 evaluation questions before submitting (${unanswered.length} remaining).`,
      );
      const firstMissingEl = document.getElementById(`question-${unanswered[0]}`);
      firstMissingEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentName: studentName.trim(),
          yearOfStudy,
          department,
          email: student.email,
          answers,
          suggestions,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to submit feedback. Please try again.');
        return;
      }

      setJustSubmitted(true);
      onSubmitted(data.submission);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('Network error while submitting feedback. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Duplicate submission guard / Post-submission confirmation screen
  if (existingSubmission) {
    const formattedDate = new Date(existingSubmission.submittedAt).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  {justSubmitted
                    ? 'Feedback Submitted Successfully'
                    : 'Feedback Already Submitted'}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {justSubmitted
                    ? 'Thank you for sharing your evaluation. Your responses have been recorded by the Training & Placement Cell.'
                    : 'Each student may submit one placement training evaluation per academic drive. Duplicate submissions are disabled.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Student Name</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {existingSubmission.studentName}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Year &amp; Department</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {existingSubmission.yearOfStudy} · {existingSubmission.department}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Email Address</p>
              <p className="mt-0.5 truncate font-mono text-xs text-slate-800">
                {existingSubmission.email}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Recorded On</p>
              <p className="mt-0.5 text-sm font-medium text-slate-900 tabular-nums">
                {formattedDate}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Submitted Ratings</h2>
              <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                Mean Score: {existingSubmission.averageScore.toFixed(2)} / 4.00
              </span>
            </div>

            <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
              {FEEDBACK_QUESTIONS.map((q) => {
                const rating = existingSubmission.answers[q.key];
                return (
                  <div
                    key={q.key}
                    className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <span className="text-sm text-slate-700">
                      <span className="mr-2 font-mono text-xs text-slate-400 tabular-nums">
                        {String(q.number).padStart(2, '0')}.
                      </span>
                      {q.text}
                    </span>
                    <span
                      className={`shrink-0 text-sm font-semibold whitespace-nowrap ${
                        rating === 'Very Good'
                          ? 'text-blue-700'
                          : rating === 'Good'
                            ? 'text-emerald-700'
                            : rating === 'Average'
                              ? 'text-amber-700'
                              : 'text-red-700'
                      }`}
                    >
                      {rating}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {existingSubmission.suggestions && (
            <div className="mt-6 border-t border-slate-200 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">Your Suggestions</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {existingSubmission.suggestions}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Student Evaluation · Placement Training Programme
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Placement Training Feedback Form
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
            <span>Signed in as {student.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-xs text-slate-500">{student.email}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="block text-xs text-slate-500">Completion</span>
            <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
              {answeredCount} / {FEEDBACK_QUESTIONS.length} questions
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-8" noValidate>
        {/* Section 1: Student Details */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="text-lg font-bold text-slate-900">1. Student Details</h2>
            <p className="mt-1 text-sm text-slate-500">
              Confirm your academic profile before completing the training evaluation.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="fb-name" className="block text-sm font-medium text-slate-700">
                Student Name <span className="text-red-600">*</span>
              </label>
              <input
                id="fb-name"
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="fb-email" className="block text-sm font-medium text-slate-700">
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="fb-email"
                type="email"
                readOnly
                value={student.email}
                className="mt-1.5 block w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-600"
              />
            </div>

            <div>
              <label htmlFor="fb-dept" className="block text-sm font-medium text-slate-700">
                Department <span className="text-red-600">*</span>
              </label>
              <select
                id="fb-dept"
                required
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

            <div>
              <span className="block text-sm font-medium text-slate-700">
                Year of Study <span className="text-red-600">*</span>
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {YEARS_OF_STUDY.map((yr) => {
                  const selected = yearOfStudy === yr;
                  return (
                    <label
                      key={yr}
                      className={`flex min-h-[42px] cursor-pointer items-center justify-center rounded-lg border px-2.5 py-2 text-center text-xs font-medium transition-colors sm:text-sm ${
                        selected
                          ? 'border-blue-700 bg-blue-50 text-blue-900'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="yearOfStudy"
                        value={yr}
                        checked={selected}
                        onChange={() => setYearOfStudy(yr)}
                        className="sr-only"
                      />
                      <span className="whitespace-nowrap">{yr}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Feedback Questions */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                2. Placement Training Feedback Questions
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Select one rating for each question below. All nine items are required.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ClipboardCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <span className="tabular-nums">
                {answeredCount} of {FEEDBACK_QUESTIONS.length} completed
              </span>
            </div>
          </div>

          <div className="mt-6 divide-y divide-slate-200">
            {FEEDBACK_QUESTIONS.map((q) => {
              const selectedValue = answers[q.key];
              const isMissing = missingKeys.includes(q.key);
              return (
                <fieldset
                  key={q.key}
                  id={`question-${q.key}`}
                  className={`py-5 first:pt-2 last:pb-2 ${
                    isMissing ? 'rounded-lg bg-red-50/50 px-3 -mx-3' : ''
                  }`}
                >
                  <legend className="text-sm font-semibold text-slate-900 sm:text-base">
                    <span className="mr-2 font-mono text-xs text-blue-700 tabular-nums">
                      Q{q.number}.
                    </span>
                    {q.text} <span className="text-red-600">*</span>
                  </legend>

                  {isMissing && (
                    <p className="mt-1 text-xs font-medium text-red-700">
                      Please select one option for this question.
                    </p>
                  )}

                  <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {RATING_OPTIONS.map((option) => {
                      const checked = selectedValue === option;
                      return (
                        <label
                          key={option}
                          className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                            checked
                              ? 'border-blue-700 bg-blue-50 text-blue-900'
                              : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.key}
                            value={option}
                            checked={checked}
                            onChange={() => handleSelectAnswer(q.key, option)}
                            className="h-4 w-4 accent-blue-700"
                          />
                          <span className="whitespace-nowrap">{option}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </section>

        {/* Section 3: Suggestions */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="text-lg font-bold text-slate-900">3. Suggestions &amp; Comments</h2>
            <p className="mt-1 text-sm text-slate-500">
              Share specific recommendations on topics, trainers, mock interviews, or scheduling.
            </p>
          </div>

          <div className="mt-5">
            <label htmlFor="fb-suggestions" className="block text-sm font-medium text-slate-700">
              Additional Comments
            </label>
            <textarea
              id="fb-suggestions"
              rows={4}
              maxLength={1500}
              value={suggestions}
              onChange={(e) => setSuggestions(e.target.value)}
              placeholder="Write your suggestions for improving future placement training sessions..."
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
            />
            <div className="mt-1.5 flex justify-end text-xs text-slate-500 tabular-nums">
              {suggestions.length} / 1500 characters
            </div>
          </div>
        </section>

        {/* Submit Bar */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row">
          <p className="text-sm text-slate-600">
            Submitting as <span className="font-semibold text-slate-900">{student.email}</span>.
            Only one submission is allowed per student.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Submitting Feedback...' : 'Submit Feedback'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
