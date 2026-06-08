'use client';

import { useState, useRef, useCallback } from 'react';
import { Volume2, Loader2, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AudioButtonProps {
  audioUrl: string | null | undefined;
  word: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function AudioButton({ audioUrl, word, size = 'md', className }: AudioButtonProps) {
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleClick = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (playing && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setPlaying(false);
      return;
    }

    setLoading(true);
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio(audioUrl!);
        audioRef.current.onended = () => setPlaying(false);
        audioRef.current.onerror = () => { setPlaying(false); setLoading(false); };
      }
      await audioRef.current.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  }, [audioUrl, playing]);

  if (!audioUrl) return null;

  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  const btnSize = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';

  return (
    <button
      onClick={handleClick}
      aria-label={`Hear "${word}" pronounced`}
      className={cn(
        'rounded-full flex items-center justify-center transition-all duration-200 shrink-0',
        btnSize,
        playing
          ? 'bg-fiji-blue text-white shadow-md shadow-fiji-blue/30'
          : 'bg-fiji-blue/10 text-fiji-blue hover:bg-fiji-blue/20 hover:shadow-sm',
        className
      )}
    >
      {loading ? (
        <Loader2 className={cn(iconSize, 'animate-spin')} />
      ) : playing ? (
        <Square className={cn(iconSize, 'fill-current')} />
      ) : (
        <Volume2 className={iconSize} />
      )}
    </button>
  );
}
