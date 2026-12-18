import React from 'react';
import {
  RATING_OPTIONS,
  type DepartmentSummary,
  type FeedbackAnalytics,
  type QuestionSummary,
  type RatingOption,
} from '../shared/feedbackConfig.ts';

const RATING_COLORS: Record<RatingOption, string> = {
  'Very Good': '#1d4ed8', // royal blue-700
  'Good': '#3b82f6',      // blue-500
  'Average': '#94a3b8',   // slate-400
  'Bad': '#ef4444',       // red-500
};

export function OverallDistributionChart({ analytics }: { analytics: FeedbackAnalytics }) {
  const total = RATING_OPTIONS.reduce((acc, opt) => acc + analytics.totalRatingCounts[opt], 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Overall Rating Breakdown</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Distribution across all {total} question responses
          </p>
        </div>
        <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
          {analytics.overallPositivePercent}% positive
        </span>
      </div>

      {total === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">
          No rating data available for the active filter.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {RATING_OPTIONS.map((option) => {
            const count = analytics.totalRatingCounts[option];
            const pct = Math.round((count / total) * 100);
            return (
              <div key={option}>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: RATING_COLORS[option] }}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-slate-800">{option}</span>
                  </div>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: RATING_COLORS[option],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Year of Study Mini Breakdown */}
      <div className="mt-6 border-t border-slate-200 pt-5">
        <h4 className="text-xs font-semibold text-slate-700">Responses by Year of Study</h4>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {analytics.yearSummaries.map((yr) => (
            <div
              key={yr.yearOfStudy}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
            >
              <p className="truncate text-xs text-slate-500">{yr.yearOfStudy}</p>
              <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                {yr.count}
              </p>
              <p className="font-mono text-xs text-blue-700 tabular-nums">
                {yr.count > 0 ? `${yr.averageScore.toFixed(2)} avg` : '—'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DepartmentScoreChart({
  departments,
}: {
  departments: DepartmentSummary[];
}) {
  const activeDepts = departments.filter((d) => d.count > 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Department Mean Scores</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Average training score out of 4.00 by academic department
          </p>
        </div>
      </div>

      {activeDepts.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">
          No department records match the selected filters.
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {activeDepts.map((dept) => {
            const widthPct = Math.round((dept.averageScore / 4) * 100);
            return (
              <div key={dept.department}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-slate-800" title={dept.department}>
                    {dept.department}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-slate-600 tabular-nums">
                    {dept.averageScore.toFixed(2)} / 4.00 · {dept.count}{' '}
                    {dept.count === 1 ? 'student' : 'students'}
                  </span>
                </div>
                <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-700 transition-all duration-300"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function QuestionBreakdownChart({
  questions,
}: {
  questions: QuestionSummary[];
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Question-by-Question Rating Statistics
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Stacked distribution across all nine placement training metrics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          {RATING_OPTIONS.map((opt) => (
            <div key={opt} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: RATING_COLORS[opt] }}
                aria-hidden="true"
              />
              <span>{opt}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {questions.map((q) => {
          const total = q.total || 1;
          return (
            <div key={q.key} className="grid grid-cols-1 items-center gap-2 lg:grid-cols-12 lg:gap-4">
              <div className="lg:col-span-5">
                <p className="text-sm font-medium text-slate-800">
                  <span className="mr-1.5 font-mono text-xs text-blue-700 tabular-nums">
                    Q{q.number}.
                  </span>
                  {q.text}
                </p>
              </div>

              <div className="lg:col-span-5">
                <div
                  className="flex h-6 w-full overflow-hidden rounded-md bg-slate-100"
                  role="img"
                  aria-label={`Question ${q.number}: Very Good ${q.counts['Very Good']}, Good ${q.counts.Good}, Average ${q.counts.Average}, Bad ${q.counts.Bad}`}
                >
                  {q.total > 0 &&
                    RATING_OPTIONS.map((opt) => {
                      const pct = (q.counts[opt] / total) * 100;
                      if (pct === 0) return null;
                      return (
                        <div
                          key={opt}
                          title={`${opt}: ${q.counts[opt]} (${Math.round(pct)}%)`}
                          style={{
                            width: `${pct}%`,
                            backgroundColor: RATING_COLORS[opt],
                          }}
                          className="flex items-center justify-center text-[11px] font-semibold text-white tabular-nums transition-all duration-300"
                        >
                          {pct >= 11 ? q.counts[opt] : ''}
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs lg:col-span-2 lg:justify-end lg:gap-3">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {q.averageScore.toFixed(2)} / 4.0
                </span>
                <span className="font-mono text-blue-700 tabular-nums">{q.positivePercent}%+</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
