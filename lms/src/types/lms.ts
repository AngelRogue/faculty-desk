export type UserRole = 'student' | 'instructor' | 'admin';

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CourseStatus = 'draft' | 'pending_review' | 'published';

export type LessonType = 'video' | 'text' | 'pdf' | 'quiz';

export interface LessonResource {
  id: string;
  title: string;
  fileType: 'PDF' | 'Guide' | 'Slides' | 'Checklist';
  sizeLabel: string;
  contentBody: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonQuiz {
  title: string;
  passThreshold: number;
  questions: QuizQuestion[];
}

export interface Lesson {
  id: string;
  title: string;
  type: LessonType;
  durationMinutes: number;
  summary: string;
  videoUrl?: string;
  videoChapters?: { timeSeconds: number; label: string }[];
  contentMarkdown?: string;
  pdfHighlights?: string[];
  resources: LessonResource[];
  quiz?: LessonQuiz;
}

export interface CourseModule {
  id: string;
  title: string;
  summary: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: CourseLevel;
  price: number;
  rating: number;
  reviewCount: number;
  enrollmentCount: number;
  durationHours: number;
  thumbnailUrl: string;
  instructorId: string;
  instructorName: string;
  instructorTitle: string;
  status: CourseStatus;
  modules: CourseModule[];
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  streakDays: number;
  badges: string[];
  lastActiveDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  courseTitle: string;
  courseThumbnail: string;
  instructorName: string;
  progressPercent: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  lastLessonId?: string;
  status: 'active' | 'completed';
  nextDeadline: string;
  enrolledAt: string;
  updatedAt: string;
}

export interface LessonProgress {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  playbackSeconds: number;
  completedAt?: string;
  updatedAt: string;
}

export interface QuizSubmission {
  id: string;
  userId: string;
  studentName: string;
  courseId: string;
  courseInstructorId: string;
  courseTitle: string;
  lessonId: string;
  quizTitle: string;
  selectedAnswers: number[];
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  passThreshold: number;
  passed: boolean;
  reviewedByInstructor?: boolean;
  instructorFeedback?: string;
  submittedAt: string;
}

export interface DiscussionReply {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

export interface DiscussionPost {
  id: string;
  courseId: string;
  lessonId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  title: string;
  body: string;
  upvotes: number;
  upvotedBy: string[];
  resolved: boolean;
  replies: DiscussionReply[];
  createdAt: string;
  updatedAt: string;
}

export interface Certificate {
  id: string;
  userId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  instructorName: string;
  verificationCode: string;
  issuedAt: string;
}
