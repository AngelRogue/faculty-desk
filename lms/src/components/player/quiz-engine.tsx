'use client';

import React, { useState } from 'react';
import { Award, CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { Badge, Button } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import type { LessonQuiz, QuizSubmission } from '@/types/lms';

interface QuizEngineProps {
  quiz: LessonQuiz;
  latestSubmission?: QuizSubmission;
  onSubmitQuiz: (params: {
    selectedAnswers: number[];
    correctCount: number;
    totalQuestions: number;
  }) => Promise<QuizSubmission | null>;
}

export function QuizEngine({
  quiz,
  latestSubmission,
  onSubmitQuiz,
}: QuizEngineProps) {
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmission | null>(
    latestSubmission || null
  );

  const allAnswered =
    quiz.questions.length > 0 &&
    quiz.questions.every((_, idx) => typeof selected[idx] === 'number');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allAnswered) return;
    setSubmitting(true);
    try {
      const selectedAnswers = quiz.questions.map((_, idx) => selected[idx]);
      const correctCount = quiz.questions.reduce(
        (acc, q, idx) => acc + (selectedAnswers[idx] === q.correctIndex ? 1 : 0),
        0
      );
      const saved = await onSubmitQuiz({
        selectedAnswers,
        correctCount,
        totalQuestions: quiz.questions.length,
      });
      if (saved) {
        setResult(saved);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setSelected({});
    setResult(null);
  };

  return (
    <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 className="text-xl font-bold text-[var(--ink-primary)]">
              {quiz.title}
            </h2>
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            {quiz.questions.length} multiple-choice questions · Passing score:{' '}
            <span className="font-semibold text-[var(--ink-primary)]">
              {quiz.passThreshold}%
            </span>
          </p>
        </div>

        {result && (
          <Badge tone={result.passed ? 'success' : 'danger'} className="text-xs px-3 py-1">
            {result.passed ? 'Passed' : 'Needs Review'} · {result.scorePercent}%
          </Badge>
        )}
      </div>

      {/* Graded Result Banner */}
      {result && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            'rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4',
            result.passed
              ? 'border-emerald-300 dark:border-emerald-800 bg-[var(--accent-success-soft)]'
              : 'border-red-300 dark:border-red-800 bg-[var(--accent-danger-soft)]'
          )}
        >
          <div className="flex items-start gap-3">
            {result.passed ? (
              <Award className="h-6 w-6 text-[var(--accent-success)] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <XCircle className="h-6 w-6 text-[var(--accent-danger)] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <p className="font-bold text-[var(--ink-primary)]">
                {result.passed
                  ? `Assessment passed with ${result.scorePercent}% (${result.correctCount}/${result.totalQuestions})`
                  : `Score: ${result.scorePercent}% (${result.correctCount}/${result.totalQuestions}) — ${quiz.passThreshold}% required to pass`}
              </p>
              <p className="text-sm text-[var(--ink-secondary)]">
                {result.passed
                  ? 'This lesson has been automatically marked complete and saved to your transcript.'
                  : 'Review the detailed explanations below and retry when ready.'}
              </p>
            </div>
          </div>

          <Button variant="secondary" size="sm" onClick={handleRetry} className="shrink-0">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retake Quiz
          </Button>
        </div>
      )}

      {/* Questions */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {quiz.questions.map((question, qIdx) => {
          const chosenIndex = result
            ? result.selectedAnswers[qIdx]
            : selected[qIdx];

          return (
            <fieldset
              key={question.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5 space-y-3"
            >
              <legend className="text-sm sm:text-base font-semibold text-[var(--ink-primary)] leading-snug">
                <span className="font-mono text-xs text-[var(--ink-muted)] mr-2">
                  Q{qIdx + 1}.
                </span>
                {question.prompt}
              </legend>

              <div className="space-y-2 pt-1">
                {question.options.map((option, optIdx) => {
                  const isSelected = chosenIndex === optIdx;
                  const isCorrectOpt = optIdx === question.correctIndex;
                  const showFeedback = Boolean(result);

                  return (
                    <label
                      key={`${question.id}-${optIdx}`}
                      className={cn(
                        'flex items-start gap-3 rounded-lg border p-3 text-sm transition-colors cursor-pointer',
                        !showFeedback &&
                          isSelected &&
                          'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]',
                        !showFeedback &&
                          !isSelected &&
                          'border-[var(--border-subtle)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)]',
                        showFeedback &&
                          isCorrectOpt &&
                          'border-emerald-500 bg-[var(--accent-success-soft)]',
                        showFeedback &&
                          isSelected &&
                          !isCorrectOpt &&
                          'border-red-500 bg-[var(--accent-danger-soft)]',
                        showFeedback &&
                          !isCorrectOpt &&
                          !isSelected &&
                          'border-[var(--border-subtle)] bg-[var(--surface-elevated)] opacity-75'
                      )}
                    >
                      <input
                        type="radio"
                        name={`question-${qIdx}`}
                        checked={isSelected}
                        disabled={Boolean(result)}
                        onChange={() =>
                          setSelected((prev) => ({ ...prev, [qIdx]: optIdx }))
                        }
                        className="mt-0.5 accent-[var(--accent-primary)]"
                      />
                      <span className="flex-1 text-[var(--ink-primary)]">
                        {option}
                      </span>
                      {showFeedback && isCorrectOpt && (
                        <CheckCircle2
                          className="h-4 w-4 text-[var(--accent-success)] shrink-0 mt-0.5"
                          aria-label="Correct answer"
                        />
                      )}
                      {showFeedback && isSelected && !isCorrectOpt && (
                        <XCircle
                          className="h-4 w-4 text-[var(--accent-danger)] shrink-0 mt-0.5"
                          aria-label="Incorrect answer"
                        />
                      )}
                    </label>
                  );
                })}
              </div>

              {result && (
                <div className="mt-3 rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)] leading-relaxed">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    Explanation:{' '}
                  </span>
                  {question.explanation}
                </div>
              )}
            </fieldset>
          );
        })}

        {!result && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-[var(--ink-muted)]">
              Answered {Object.keys(selected).length} of {quiz.questions.length} questions
            </p>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={!allAnswered || submitting}
            >
              {submitting ? 'Grading...' : 'Submit Quiz for Automated Grading'}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
