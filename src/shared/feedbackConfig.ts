export type RatingOption = 'Very Good' | 'Good' | 'Average' | 'Bad';

export type YearOfStudy = 'Second Year' | 'Third Year' | 'Final Year';

export type QuestionKey =
  | 'q1_useful'
  | 'q2_trainer'
  | 'q3_aptitude'
  | 'q4_communication'
  | 'q5_technical'
  | 'q6_mock_interviews'
  | 'q7_doubts'
  | 'q8_schedule'
  | 'q9_overall';

export interface FeedbackQuestion {
  key: QuestionKey;
  number: number;
  text: string;
  shortLabel: string;
}

export const RATING_OPTIONS: readonly RatingOption[] = [
  'Very Good',
  'Good',
  'Average',
  'Bad',
] as const;

export const RATING_SCORES: Record<RatingOption, number> = {
  'Very Good': 4,
  'Good': 3,
  'Average': 2,
  'Bad': 1,
};

export const YEARS_OF_STUDY: readonly YearOfStudy[] = [
  'Second Year',
  'Third Year',
  'Final Year',
] as const;

export const DEPARTMENTS: readonly string[] = [
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical & Electronics',
  'Mechanical Engineering',
  'Civil Engineering',
] as const;

export const FEEDBACK_QUESTIONS: readonly FeedbackQuestion[] = [
  {
    key: 'q1_useful',
    number: 1,
    text: 'Was the placement training programme useful?',
    shortLabel: 'Programme Usefulness',
  },
  {
    key: 'q2_trainer',
    number: 2,
    text: 'Was the trainer effective in explaining concepts?',
    shortLabel: 'Trainer Effectiveness',
  },
  {
    key: 'q3_aptitude',
    number: 3,
    text: 'Did aptitude training improve your problem-solving skills?',
    shortLabel: 'Aptitude Training',
  },
  {
    key: 'q4_communication',
    number: 4,
    text: 'Did communication training improve your confidence?',
    shortLabel: 'Communication Skills',
  },
  {
    key: 'q5_technical',
    number: 5,
    text: 'Were technical training sessions helpful?',
    shortLabel: 'Technical Sessions',
  },
  {
    key: 'q6_mock_interviews',
    number: 6,
    text: 'Were mock interviews useful?',
    shortLabel: 'Mock Interviews',
  },
  {
    key: 'q7_doubts',
    number: 7,
    text: 'Were your doubts clarified properly?',
    shortLabel: 'Doubt Clarification',
  },
  {
    key: 'q8_schedule',
    number: 8,
    text: 'Was the training schedule convenient?',
    shortLabel: 'Schedule Convenience',
  },
  {
    key: 'q9_overall',
    number: 9,
    text: 'Are you satisfied with the overall placement training?',
    shortLabel: 'Overall Satisfaction',
  },
] as const;

export type FeedbackAnswers = Record<QuestionKey, RatingOption>;

export interface FeedbackSubmission {
  id: string;
  studentName: string;
  yearOfStudy: YearOfStudy;
  department: string;
  email: string;
  answers: FeedbackAnswers;
  suggestions: string;
  averageScore: number;
  submittedAt: string;
}

export interface StudentSessionUser {
  id: string;
  name: string;
  email: string;
  department: string;
  yearOfStudy: YearOfStudy;
  hasSubmitted: boolean;
}

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  role: 'Placement Officer' | 'Coordinator';
}

export interface QuestionSummary {
  key: QuestionKey;
  number: number;
  text: string;
  shortLabel: string;
  counts: Record<RatingOption, number>;
  total: number;
  averageScore: number;
  positivePercent: number;
}

export interface DepartmentSummary {
  department: string;
  count: number;
  averageScore: number;
  positivePercent: number;
}

export interface YearSummary {
  yearOfStudy: YearOfStudy;
  count: number;
  averageScore: number;
}

export interface FeedbackAnalytics {
  totalResponses: number;
  overallAverageScore: number;
  overallPositivePercent: number;
  totalRatingCounts: Record<RatingOption, number>;
  questionSummaries: QuestionSummary[];
  departmentSummaries: DepartmentSummary[];
  yearSummaries: YearSummary[];
}
