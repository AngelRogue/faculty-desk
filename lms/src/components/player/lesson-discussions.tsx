'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquare, Send, ThumbsUp } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import {
  createDiscussionPost,
  replyToDiscussionPost,
  subscribeLessonDiscussions,
  toggleDiscussionResolved,
  toggleUpvoteDiscussionPost,
} from '@/lib/firestore-service';
import { Badge, Button } from '@/components/ui/primitives';
import { formatShortDate } from '@/lib/utils';
import type { DiscussionPost } from '@/types/lms';

export function LessonDiscussions({
  courseId,
  courseInstructorId,
  lessonId,
  lessonTitle,
}: {
  courseId: string;
  courseInstructorId: string;
  lessonId: string;
  lessonTitle: string;
}) {
  const { user, profile, requireSignIn } = useAuth();
  const [posts, setPosts] = useState<DiscussionPost[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user) {
      setPosts([]);
      return;
    }
    const unsub = subscribeLessonDiscussions(courseId, lessonId, setPosts);
    return () => unsub();
  }, [user, courseId, lessonId]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setPosting(true);
    try {
      const activeUser = await requireSignIn();
      if (!activeUser) return;
      await createDiscussionPost({
        user: activeUser,
        role: profile?.role || 'student',
        courseId,
        lessonId,
        title,
        body,
      });
      setTitle('');
      setBody('');
    } finally {
      setPosting(false);
    }
  };

  const handleReply = async (postId: string) => {
    const draft = (replyDrafts[postId] || '').trim();
    if (!draft) return;
    const activeUser = await requireSignIn();
    if (!activeUser) return;
    await replyToDiscussionPost({
      postId,
      user: activeUser,
      role: profile?.role || 'student',
      body: draft,
    });
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  return (
    <div className="space-y-6">
      {/* New Question Composer */}
      <form
        onSubmit={handleCreatePost}
        className="surface-subtle rounded-xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">
            Ask a question about &ldquo;{lessonTitle}&rdquo;
          </h3>
          {!user && (
            <span className="text-xs text-[var(--ink-muted)]">
              Sign in with Google to post and view live Q&amp;A threads
            </span>
          )}
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={180}
          placeholder="Summarize your question in one line..."
          aria-label="Question title"
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
        />
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={2500}
          placeholder="Add context, timestamp, or what you tried so instructors and peers can help..."
          aria-label="Question details"
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={posting || !title.trim() || !body.trim()}
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {posting ? 'Posting...' : 'Post Question'}
          </Button>
        </div>
      </form>

      {/* Thread List */}
      {!user ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center space-y-3">
          <MessageSquare className="mx-auto h-7 w-7 text-[var(--ink-muted)]" aria-hidden="true" />
          <p className="text-sm text-[var(--ink-secondary)]">
            Sign in with Google to join the live lesson discussion thread with instructors and peers.
          </p>
          <Button variant="secondary" size="sm" onClick={() => void requireSignIn()}>
            Sign in with Google
          </Button>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-8 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">
            No questions posted for this lesson yet. Start the discussion above!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <article
              key={post.id}
              className="surface-card rounded-xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-sm sm:text-base text-[var(--ink-primary)]">
                      {post.title}
                    </h4>
                    {post.resolved && (
                      <Badge tone="success">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Resolved
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {post.authorName}{' '}
                    <span className="uppercase text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] ml-1">
                      {post.authorRole}
                    </span>{' '}
                    · {formatShortDate(post.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void toggleUpvoteDiscussionPost(
                        post.id,
                        user.uid,
                        (post.upvotedBy || []).includes(user.uid)
                      )
                    }
                    aria-pressed={(post.upvotedBy || []).includes(user.uid)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      (post.upvotedBy || []).includes(user.uid)
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                    {post.upvotes}
                  </button>
                  {(post.authorId === user.uid ||
                    courseInstructorId === user.uid ||
                    profile?.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() =>
                        void toggleDiscussionResolved(post.id, !post.resolved)
                      }
                      className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      {post.resolved ? 'Reopen' : 'Mark Resolved'}
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm text-[var(--ink-secondary)] whitespace-pre-wrap leading-relaxed">
                {post.body}
              </p>

              {/* Replies */}
              {post.replies.length > 0 && (
                <div className="space-y-2.5 border-l-2 border-[var(--border-subtle)] pl-4">
                  {post.replies.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-lg bg-[var(--surface-subtle)] p-3 space-y-1"
                    >
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {rep.authorName}
                        </span>
                        <Badge tone={rep.authorRole === 'student' ? 'neutral' : 'primary'}>
                          {rep.authorRole}
                        </Badge>
                        <span className="text-[var(--ink-muted)]">
                          {formatShortDate(rep.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--ink-secondary)]">
                        {rep.body}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply Input */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={replyDrafts[post.id] || ''}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({
                      ...prev,
                      [post.id]: e.target.value,
                    }))
                  }
                  placeholder="Write a helpful reply..."
                  aria-label="Write a reply"
                  className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-1.5 text-sm text-[var(--ink-primary)]"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleReply(post.id)}
                >
                  Reply
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
