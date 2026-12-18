'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

interface VideoPlayerProps {
  src?: string;
  poster?: string;
  title: string;
  initialSeconds: number;
  chapters?: { timeSeconds: number; label: string }[];
  onSavePosition: (seconds: number) => void;
  onCompleteSuggest?: () => void;
}

const SPEEDS = [1, 1.25, 1.5, 2];

export function VideoPlayer({
  src,
  poster,
  title,
  initialSeconds,
  chapters = [],
  onSavePosition,
  onCompleteSuggest,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSavedRef = useRef<number>(initialSeconds);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(initialSeconds);
  const [duration, setDuration] = useState(0);
  const [resumedBanner, setResumedBanner] = useState(initialSeconds > 0);

  useEffect(() => {
    setCurrentTime(initialSeconds);
    lastSavedRef.current = initialSeconds;
    setResumedBanner(initialSeconds > 0);
    setIsPlaying(false);
  }, [src, initialSeconds]);

  const handleLoadedMetadata = () => {
    const el = videoRef.current;
    if (!el) return;
    setDuration(el.duration || 0);
    if (initialSeconds > 0 && initialSeconds < (el.duration || Infinity)) {
      el.currentTime = initialSeconds;
    }
  };

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setIsPlaying(true);
      setResumedBanner(false);
    } else {
      el.pause();
      setIsPlaying(false);
      onSavePosition(el.currentTime);
    }
  };

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el) return;
    setCurrentTime(el.currentTime);
    if (Math.abs(el.currentTime - lastSavedRef.current) >= 4) {
      lastSavedRef.current = el.currentTime;
      onSavePosition(el.currentTime);
    }
  };

  const seekTo = (seconds: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(seconds, duration || seconds));
    setCurrentTime(el.currentTime);
    onSavePosition(el.currentTime);
  };

  const cycleSpeed = () => {
    const nextIdx = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(nextIdx);
    if (videoRef.current) {
      videoRef.current.playbackRate = SPEEDS[nextIdx];
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-zinc-950 shadow-sm">
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          playsInline
          muted={muted}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => {
            setIsPlaying(false);
            onSavePosition(0);
            onCompleteSuggest?.();
          }}
          onClick={togglePlay}
          aria-label={`Video lecture: ${title}`}
          className="aspect-video w-full object-cover cursor-pointer"
        />

        {resumedBanner && initialSeconds > 0 && (
          <div className="absolute top-3 left-3 flex items-center gap-2 rounded-lg bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
            <span>Resuming at {formatDuration(initialSeconds)}</span>
            <button
              type="button"
              onClick={() => {
                seekTo(0);
                setResumedBanner(false);
              }}
              className="underline text-blue-300 hover:text-blue-200 cursor-pointer"
            >
              Restart
            </button>
          </div>
        )}

        {/* Controls Bar */}
        <div className="bg-zinc-950/95 px-4 py-3 text-white space-y-2 border-t border-zinc-800">
          <input
            type="range"
            min={0}
            max={duration || 10}
            step={0.25}
            value={currentTime}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label="Seek video timeline"
            className="w-full accent-blue-500 cursor-pointer h-1.5"
          />

          <div className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekTo(Math.max(0, currentTime - 10))}
                aria-label="Rewind 10 seconds"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute video' : 'Mute video'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <span className="font-mono text-zinc-300 pl-1">
                {formatDuration(currentTime)} / {formatDuration(duration)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cycleSpeed}
                aria-label="Change playback speed"
                className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 font-mono font-semibold hover:bg-white/20 transition-colors cursor-pointer"
              >
                <FastForward className="h-3 w-3" aria-hidden="true" />
                {SPEEDS[speedIndex]}x
              </button>
            </div>
          </div>
        </div>
      </div>

      {chapters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--ink-muted)] mr-1">
            Chapters:
          </span>
          {chapters.map((ch) => (
            <button
              key={ch.label}
              type="button"
              onClick={() => seekTo(ch.timeSeconds)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              {ch.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
