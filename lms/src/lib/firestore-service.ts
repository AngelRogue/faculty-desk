'use client';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  addDoc,
  increment,
  arrayUnion,
  arrayRemove,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { getClientDb, handleFirestoreError, OperationType } from '@/lib/firebase';
import { getAllCourseLessons, slugify } from '@/lib/utils';
import type {
  Certificate,
  Course,
  CourseStatus,
  DiscussionPost,
  DiscussionReply,
  Enrollment,
  LessonProgress,
  QuizSubmission,
  UserProfile,
  UserRole,
} from '@/types/lms';

const BOOTSTRAP_ADMIN_EMAIL = 'devilgamer167@gmail.com';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00Z`).getTime();
  const b = new Date(`${dateB}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export async function syncUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(getClientDb(), 'users', user.uid);
  const now = new Date().toISOString();
  const today = todayIsoDate();

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      const gap = existing.lastActiveDate
        ? daysBetween(existing.lastActiveDate, today)
        : 0;
      const nextStreak =
        gap === 1
          ? (existing.streakDays || 1) + 1
          : gap > 1
            ? 1
            : Math.max(1, existing.streakDays || 1);

      const updated: Partial<UserProfile> = {
        displayName: user.displayName || existing.displayName || 'Learner',
        photoURL: user.photoURL || existing.photoURL || '',
        streakDays: nextStreak,
        lastActiveDate: today,
        updatedAt: now,
      };
      await updateDoc(userRef, updated);
      return { ...existing, ...updated };
    }

    const isBootstrapAdmin =
      user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified;

    const profile: UserProfile = {
      uid: user.uid,
      displayName: user.displayName || user.email?.split('@')[0] || 'Learner',
      email: user.email || '',
      photoURL: user.photoURL || '',
      role: isBootstrapAdmin ? 'admin' : 'student',
      streakDays: 1,
      badges: ['first-login'],
      lastActiveDate: today,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(userRef, profile);
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export function subscribePublishedCourses(
  onData: (courses: Course[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(getClientDb(), 'courses'), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Course), id: d.id }))
        .sort((a, b) => b.enrollmentCount - a.enrollmentCount);
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, 'courses');
    }
  );
}

export function subscribeInstructorCourses(
  instructorId: string,
  onData: (courses: Course[]) => void
): Unsubscribe {
  const q = query(
    collection(getClientDb(), 'courses'),
    where('instructorId', '==', instructorId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Course), id: d.id }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'courses')
  );
}

export function subscribeAllCoursesAdmin(
  onData: (courses: Course[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(getClientDb(), 'courses'),
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Course), id: d.id }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'courses')
  );
}

export function subscribeAllUsersAdmin(
  onData: (users: UserProfile[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(getClientDb(), 'users'),
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as UserProfile), uid: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'users')
  );
}

export function subscribeUserEnrollments(
  userId: string,
  onData: (enrollments: Enrollment[]) => void
): Unsubscribe {
  const q = query(
    collection(getClientDb(), 'enrollments'),
    where('userId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Enrollment), id: d.id }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'enrollments')
  );
}

export function subscribeCourseLessonProgress(
  userId: string,
  courseId: string,
  onData: (progressMap: Record<string, LessonProgress>) => void
): Unsubscribe {
  const q = query(
    collection(getClientDb(), 'lessonProgress'),
    where('userId', '==', userId),
    where('courseId', '==', courseId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, LessonProgress> = {};
      snap.docs.forEach((d) => {
        const item = { ...(d.data() as LessonProgress), id: d.id };
        map[item.lessonId] = item;
      });
      onData(map);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'lessonProgress')
  );
}

export function subscribeUserQuizSubmissions(
  userId: string,
  onData: (submissions: QuizSubmission[]) => void
): Unsubscribe {
  const q = query(
    collection(getClientDb(), 'quizSubmissions'),
    where('userId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as QuizSubmission), id: d.id }))
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'quizSubmissions')
  );
}

export function subscribeCourseQuizSubmissions(
  courseId: string,
  instructorId: string,
  onData: (submissions: QuizSubmission[]) => void
): Unsubscribe {
  const q = query(
    collection(getClientDb(), 'quizSubmissions'),
    where('courseId', '==', courseId),
    where('courseInstructorId', '==', instructorId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as QuizSubmission), id: d.id }))
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'quizSubmissions')
  );
}

export function subscribeUserCertificates(
  userId: string,
  onData: (certs: Certificate[]) => void
): Unsubscribe {
  const q = query(
    collection(getClientDb(), 'certificates'),
    where('userId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Certificate), id: d.id }))
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'certificates')
  );
}

export function subscribeLessonDiscussions(
  courseId: string,
  lessonId: string,
  onData: (posts: DiscussionPost[]) => void
): Unsubscribe {
  const q = query(
    collection(getClientDb(), 'discussions'),
    where('courseId', '==', courseId),
    where('lessonId', '==', lessonId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as DiscussionPost), id: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'discussions')
  );
}

export async function enrollInCourse(
  user: User,
  course: Course
): Promise<Enrollment> {
  const enrollmentId = `${user.uid}_${course.id}`;
  const ref = doc(getClientDb(), 'enrollments', enrollmentId);
  const now = new Date().toISOString();
  const lessons = getAllCourseLessons(course);
  const deadline = new Date(Date.now() + 14 * 86_400_000).toISOString();

  const payload: Enrollment = {
    id: enrollmentId,
    userId: user.uid,
    courseId: course.id,
    courseTitle: course.title,
    courseThumbnail: course.thumbnailUrl,
    instructorName: course.instructorName,
    progressPercent: 0,
    completedLessonsCount: 0,
    totalLessonsCount: Math.max(1, lessons.length),
    lastLessonId: lessons[0]?.id || '',
    status: 'active',
    nextDeadline: deadline,
    enrolledAt: now,
    updatedAt: now,
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return { ...(existing.data() as Enrollment), id: existing.id };
    }
    await setDoc(ref, payload);
    await updateDoc(doc(getClientDb(), 'users', user.uid), {
      badges: arrayUnion('enrolled-scholar'),
      updatedAt: now,
    }).catch(() => {});
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `enrollments/${enrollmentId}`);
  }
}

export async function saveVideoPlaybackPosition(
  userId: string,
  courseId: string,
  lessonId: string,
  playbackSeconds: number
): Promise<void> {
  const progressId = `${userId}_${courseId}_${lessonId}`;
  const ref = doc(getClientDb(), 'lessonProgress', progressId);
  const now = new Date().toISOString();

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        playbackSeconds: Math.max(0, Math.floor(playbackSeconds)),
        updatedAt: now,
      });
    } else {
      await setDoc(ref, {
        id: progressId,
        userId,
        courseId,
        lessonId,
        completed: false,
        playbackSeconds: Math.max(0, Math.floor(playbackSeconds)),
        completedAt: '',
        updatedAt: now,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `lessonProgress/${progressId}`);
  }
}

export async function toggleLessonCompletion(
  user: User,
  course: Course,
  lessonId: string,
  completed: boolean,
  playbackSeconds = 0
): Promise<{ progressPercent: number; certificateIssued: boolean }> {
  const progressId = `${user.uid}_${course.id}_${lessonId}`;
  const progressRef = doc(getClientDb(), 'lessonProgress', progressId);
  const now = new Date().toISOString();

  try {
    await setDoc(
      progressRef,
      {
        id: progressId,
        userId: user.uid,
        courseId: course.id,
        lessonId,
        completed,
        playbackSeconds: Math.max(0, Math.floor(playbackSeconds)),
        completedAt: completed ? now : '',
        updatedAt: now,
      },
      { merge: true }
    );

    const q = query(
      collection(getClientDb(), 'lessonProgress'),
      where('userId', '==', user.uid),
      where('courseId', '==', course.id)
    );
    const snap = await getDocs(q);
    const completedIds = new Set(
      snap.docs
        .map((d) => d.data() as LessonProgress)
        .filter((p) => p.completed)
        .map((p) => p.lessonId)
    );

    const allLessons = getAllCourseLessons(course);
    const totalLessons = Math.max(1, allLessons.length);
    const completedCount = allLessons.filter((l) => completedIds.has(l.id)).length;
    const progressPercent = Math.round((completedCount / totalLessons) * 100);
    const isComplete = progressPercent >= 100;

    const enrollmentId = `${user.uid}_${course.id}`;
    const enrollmentRef = doc(getClientDb(), 'enrollments', enrollmentId);
    const enrollSnap = await getDoc(enrollmentRef);

    if (enrollSnap.exists()) {
      await updateDoc(enrollmentRef, {
        progressPercent,
        completedLessonsCount: completedCount,
        totalLessonsCount: totalLessons,
        lastLessonId: lessonId,
        status: isComplete ? 'completed' : 'active',
        updatedAt: now,
      });
    } else {
      await enrollInCourse(user, course);
      await updateDoc(enrollmentRef, {
        progressPercent,
        completedLessonsCount: completedCount,
        totalLessonsCount: totalLessons,
        lastLessonId: lessonId,
        status: isComplete ? 'completed' : 'active',
        updatedAt: now,
      });
    }

    let certificateIssued = false;
    if (isComplete) {
      const certId = `${user.uid}_${course.id}`;
      const certRef = doc(getClientDb(), 'certificates', certId);
      const existingCert = await getDoc(certRef);
      if (!existingCert.exists()) {
        const suffix = `${user.uid.slice(0, 4)}${course.id.slice(0, 4)}`
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, 'X');
        const cert: Certificate = {
          id: certId,
          userId: user.uid,
          studentName: user.displayName || user.email?.split('@')[0] || 'Scholar',
          courseId: course.id,
          courseTitle: course.title,
          instructorName: course.instructorName,
          verificationCode: `FD-${new Date().getFullYear()}-${suffix}-${Math.floor(1000 + Math.random() * 9000)}`,
          issuedAt: now,
        };
        await setDoc(certRef, cert);
        certificateIssued = true;
      }
      await updateDoc(doc(getClientDb(), 'users', user.uid), {
        badges: arrayUnion('course-finisher'),
        updatedAt: now,
      }).catch(() => {});
    } else if (completedCount >= 1) {
      await updateDoc(doc(getClientDb(), 'users', user.uid), {
        badges: arrayUnion('momentum-builder'),
        updatedAt: now,
      }).catch(() => {});
    }

    return { progressPercent, certificateIssued };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `lessonProgress/${progressId}`);
  }
}

export async function submitQuizAttempt(params: {
  user: User;
  course: Course;
  lessonId: string;
  quizTitle: string;
  selectedAnswers: number[];
  correctCount: number;
  totalQuestions: number;
  passThreshold: number;
}): Promise<QuizSubmission> {
  const now = new Date().toISOString();
  const scorePercent = Math.round(
    (params.correctCount / Math.max(1, params.totalQuestions)) * 100
  );
  const passed = scorePercent >= params.passThreshold;

  const submissionData: Omit<QuizSubmission, 'id'> = {
    userId: params.user.uid,
    studentName:
      params.user.displayName || params.user.email?.split('@')[0] || 'Learner',
    courseId: params.course.id,
    courseInstructorId: params.course.instructorId,
    courseTitle: params.course.title,
    lessonId: params.lessonId,
    quizTitle: params.quizTitle,
    selectedAnswers: params.selectedAnswers,
    scorePercent,
    correctCount: params.correctCount,
    totalQuestions: params.totalQuestions,
    passThreshold: params.passThreshold,
    passed,
    reviewedByInstructor: false,
    instructorFeedback: '',
    submittedAt: now,
  };

  try {
    const docRef = await addDoc(collection(getClientDb(), 'quizSubmissions'), submissionData);
    if (passed) {
      await toggleLessonCompletion(params.user, params.course, params.lessonId, true, 0);
      await updateDoc(doc(getClientDb(), 'users', params.user.uid), {
        badges: arrayUnion('quiz-ace'),
        updatedAt: now,
      }).catch(() => {});
    }
    return { ...submissionData, id: docRef.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'quizSubmissions');
  }
}

export async function createDiscussionPost(params: {
  user: User;
  role: UserRole;
  courseId: string;
  lessonId: string;
  title: string;
  body: string;
}): Promise<void> {
  const now = new Date().toISOString();
  try {
    await addDoc(collection(getClientDb(), 'discussions'), {
      courseId: params.courseId,
      lessonId: params.lessonId,
      authorId: params.user.uid,
      authorName:
        params.user.displayName || params.user.email?.split('@')[0] || 'Learner',
      authorRole: params.role,
      title: params.title.trim(),
      body: params.body.trim(),
      upvotes: 1,
      upvotedBy: [params.user.uid],
      resolved: false,
      replies: [],
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'discussions');
  }
}

export async function replyToDiscussionPost(params: {
  postId: string;
  user: User;
  role: UserRole;
  body: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const reply: DiscussionReply = {
    id: `rep-${Date.now()}`,
    authorId: params.user.uid,
    authorName:
      params.user.displayName || params.user.email?.split('@')[0] || 'Learner',
    authorRole: params.role,
    body: params.body.trim(),
    createdAt: now,
  };

  try {
    await updateDoc(doc(getClientDb(), 'discussions', params.postId), {
      replies: arrayUnion(reply),
      updatedAt: now,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `discussions/${params.postId}`);
  }
}

export async function toggleUpvoteDiscussionPost(
  postId: string,
  userId: string,
  hasUpvoted: boolean
): Promise<void> {
  try {
    await updateDoc(doc(getClientDb(), 'discussions', postId), {
      upvotedBy: hasUpvoted ? arrayRemove(userId) : arrayUnion(userId),
      upvotes: increment(hasUpvoted ? -1 : 1),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `discussions/${postId}`);
  }
}

export async function toggleDiscussionResolved(
  postId: string,
  resolved: boolean
): Promise<void> {
  try {
    await updateDoc(doc(getClientDb(), 'discussions', postId), {
      resolved,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `discussions/${postId}`);
  }
}

export async function createInstructorCourse(params: {
  user: User;
  isAdmin: boolean;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: Course['level'];
  price: number;
  durationHours: number;
  thumbnailUrl: string;
  modules: Course['modules'];
}): Promise<string> {
  const now = new Date().toISOString();
  const slug = `${slugify(params.title)}-${Date.now().toString(36).slice(-4)}`;
  const status: CourseStatus = params.isAdmin ? 'published' : 'pending_review';

  const payload: Omit<Course, 'id'> = {
    slug,
    title: params.title.trim(),
    subtitle: params.subtitle.trim(),
    description: params.description.trim(),
    category: params.category,
    level: params.level,
    price: Math.max(0, Number(params.price) || 0),
    rating: 5.0,
    reviewCount: 0,
    enrollmentCount: 0,
    durationHours: Math.max(1, Number(params.durationHours) || 4),
    thumbnailUrl: params.thumbnailUrl,
    instructorId: params.user.uid,
    instructorName:
      params.user.displayName || params.user.email?.split('@')[0] || 'Instructor',
    instructorTitle: params.isAdmin ? 'Faculty Director' : 'Course Instructor',
    status,
    modules: params.modules,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const ref = doc(getClientDb(), 'courses', slug);
    await setDoc(ref, payload);
    return slug;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `courses/${slug}`);
  }
}

export async function updateCourseStatusAdmin(
  courseId: string,
  status: CourseStatus
): Promise<void> {
  try {
    await updateDoc(doc(getClientDb(), 'courses', courseId), {
      status,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `courses/${courseId}`);
  }
}

export async function updateUserRoleAdmin(
  targetUid: string,
  role: UserRole
): Promise<void> {
  try {
    await updateDoc(doc(getClientDb(), 'users', targetUid), {
      role,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function gradeQuizSubmissionInstructor(
  submissionId: string,
  feedback: string
): Promise<void> {
  try {
    await updateDoc(doc(getClientDb(), 'quizSubmissions', submissionId), {
      reviewedByInstructor: true,
      instructorFeedback: feedback.trim(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `quizSubmissions/${submissionId}`
    );
  }
}
