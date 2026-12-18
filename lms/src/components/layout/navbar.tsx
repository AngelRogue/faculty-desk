'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Flame,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PenTool,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '@/components/providers/theme-provider';
import { useAuth } from '@/components/providers/auth-provider';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'Catalog', icon: BookOpen },
  { href: '/dashboard', label: 'Student Dashboard', icon: LayoutDashboard },
  { href: '/instructor', label: 'Instructor Studio', icon: PenTool },
  { href: '/admin', label: 'Admin Console', icon: ShieldCheck },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user, profile, loading, signIn, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <Link
            href="/"
            id="brand-home-link"
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white shadow-xs transition-transform group-hover:scale-[1.03]">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-bold text-base tracking-tight text-[var(--ink-primary)]">
                Faculty Desk
              </span>
              <span className="text-[11px] font-medium text-[var(--ink-muted)] mt-0.5">
                Learning Platform
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/'
                  ? pathname === '/' || pathname.startsWith('/courses')
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2">
            {profile && (
              <div
                title={`${profile.streakDays}-day learning streak`}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--accent-amber-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-amber)]"
              >
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{profile.streakDays}d streak</span>
              </div>
            )}

            <button
              type="button"
              id="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] transition-colors"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {loading ? (
              <div className="h-9 w-28 animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
            ) : user ? (
              <div className="flex items-center gap-2 pl-1">
                <Link
                  href="/dashboard"
                  className="hidden sm:flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1.5 hover:border-[var(--border-strong)] transition-colors"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[11px] font-bold text-white uppercase">
                    {(profile?.displayName || user.email || 'U').slice(0, 1)}
                  </div>
                  <div className="flex flex-col leading-tight text-left">
                    <span className="text-xs font-semibold text-[var(--ink-primary)] max-w-[110px] truncate">
                      {profile?.displayName || user.displayName || 'Learner'}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider font-medium text-[var(--ink-muted)]">
                      {profile?.role || 'student'}
                    </span>
                  </div>
                </Link>
                <button
                  type="button"
                  id="sign-out-btn"
                  onClick={signOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] transition-colors"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                id="google-signin-nav-btn"
                onClick={() => void signIn()}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors shadow-xs"
              >
                <span>Sign in with Google</span>
              </button>
            )}

            <button
              type="button"
              id="mobile-menu-toggle"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)]"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/' || pathname.startsWith('/courses')
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                  active
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
