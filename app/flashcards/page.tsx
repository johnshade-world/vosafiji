'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { supabase, Flashcard, Review, xpToLevel } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { RotateCcw, CheckCircle, XCircle, CreditCard } from 'lucide-react';
import { AudioButton } from '@/components/audio-button';
import { cn } from '@/lib/utils';

type ReviewWithCard = Review & { flashcard: Flashcard };

function computeNextInterval(ease: number, interval: number, quality: number) {
  const newEase = Math.max(1.3, ease + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  const newInterval = quality < 3 ? 1 : Math.round(interval * newEase);
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + newInterval);
  return { newEase, newInterval, nextDate };
}

export default function FlashcardsPage() {
  const { user, refreshProgress } = useAuth();
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [reviews, setReviews] = useState<Map<string, Review>>(new Map());
  const [dueCards, setDueCards] = useState<Flashcard[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionScore, setSessionScore] = useState({ correct: 0, incorrect: 0 });
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: flashcards }, { data: reviewData }] = await Promise.all([
        supabase.from('flashcards').select('*').limit(100),
        supabase.from('reviews').select('*').eq('user_id', user.id),
      ]);

      if (!flashcards) return;
      setCards(flashcards);

      const reviewMap = new Map<string, Review>();
      for (const r of (reviewData || [])) reviewMap.set(r.flashcard_id, r);
      setReviews(reviewMap);

      const now = new Date();
      const due = flashcards.filter(card => {
        const rev = reviewMap.get(card.id);
        if (!rev) return true;
        return new Date(rev.next_review_at) <= now;
      });
      setDueCards(due.slice(0, 20));
      setLoading(false);
    };
    load();
  }, [user]);

  const currentCard = dueCards[currentIdx];

  const handleAnswer = async (correct: boolean) => {
    if (!user || !currentCard) return;

    const quality = correct ? 5 : 1;
    const existing = reviews.get(currentCard.id);
    const ease = existing?.ease_factor ?? 2.5;
    const interval = existing?.interval_days ?? 1;
    const { newEase, newInterval, nextDate } = computeNextInterval(ease, interval, quality);

    const reviewData = {
      user_id: user.id,
      flashcard_id: currentCard.id,
      correct_count: (existing?.correct_count ?? 0) + (correct ? 1 : 0),
      incorrect_count: (existing?.incorrect_count ?? 0) + (correct ? 0 : 1),
      last_reviewed_at: new Date().toISOString(),
      next_review_at: nextDate.toISOString(),
      ease_factor: newEase,
      interval_days: newInterval,
    };

    if (existing) {
      await supabase.from('reviews').update(reviewData).eq('user_id', user.id).eq('flashcard_id', currentCard.id);
    } else {
      await supabase.from('reviews').insert(reviewData);
    }

    // +1 XP per flashcard
    const { data: prog } = await supabase.from('user_progress').select('xp, level, vocab_learned').eq('user_id', user.id).single();
    if (prog) {
      await supabase.from('user_progress').update({
        xp: prog.xp + 1,
        level: xpToLevel(prog.xp + 1),
      }).eq('user_id', user.id);
    }

    setSessionScore(s => ({ ...s, [correct ? 'correct' : 'incorrect']: s[correct ? 'correct' : 'incorrect'] + 1 }));

    if (currentIdx < dueCards.length - 1) {
      setCurrentIdx(currentIdx + 1);
      setFlipped(false);
    } else {
      await refreshProgress();
      setDone(true);
    }
  };

  const restart = () => {
    setCurrentIdx(0);
    setFlipped(false);
    setDone(false);
    setSessionScore({ correct: 0, incorrect: 0 });
    setDueCards(dueCards);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="mb-6">
        <h1 className="font-serif text-2xl font-bold">Flashcards</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {dueCards.length} cards due for review
        </p>
      </div>

      {dueCards.length === 0 ? (
        <div className="text-center py-16 bg-white border border-border rounded-2xl">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="font-semibold text-lg mb-1">All caught up!</h2>
          <p className="text-muted-foreground text-sm">No cards due. Complete more lessons to add vocabulary.</p>
        </div>
      ) : done ? (
        <div className="text-center py-12 bg-white border border-border rounded-2xl space-y-4 animate-scale-in">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <CreditCard className="w-8 h-8 text-primary" />
          </div>
          <h2 className="font-bold text-xl">Session complete!</h2>
          <div className="flex justify-center gap-8">
            <div>
              <p className="text-2xl font-bold text-green-600">{sessionScore.correct}</p>
              <p className="text-xs text-muted-foreground">Correct</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-red-500">{sessionScore.incorrect}</p>
              <p className="text-xs text-muted-foreground">Missed</p>
            </div>
          </div>
          <Button onClick={restart} variant="outline" className="gap-2">
            <RotateCcw className="w-4 h-4" />
            Review again
          </Button>
        </div>
      ) : (
        <>
          {/* Progress */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Card {currentIdx + 1} of {dueCards.length}</span>
            <div className="flex gap-3">
              <span className="text-green-600 font-medium">{sessionScore.correct} correct</span>
              <span className="text-red-500 font-medium">{sessionScore.incorrect} missed</span>
            </div>
          </div>

          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${(currentIdx / dueCards.length) * 100}%` }} />
          </div>

          {/* Flashcard */}
          <div
            className="cursor-pointer select-none"
            onClick={() => !flipped && setFlipped(true)}
          >
            <div className={cn(
              'bg-white border-2 border-border rounded-3xl p-8 min-h-56 flex flex-col items-center justify-center text-center transition-all duration-300 shadow-sm',
              flipped ? 'border-primary/30' : 'hover:border-primary/30 hover:shadow-md'
            )}>
              {!flipped ? (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Fijian</p>
                  <div className="flex items-center justify-center gap-3">
                    <h2 className="text-4xl font-bold" style={{ color: 'hsl(185, 65%, 32%)' }}>{currentCard?.fijian}</h2>
                    <AudioButton audioUrl={currentCard?.audio_url} word={currentCard?.fijian ?? ''} size="md" />
                  </div>
                  <p className="text-muted-foreground text-sm mt-4">Tap to reveal</p>
                </div>
              ) : (
                <div className="space-y-3 animate-fade-in">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">English</p>
                  <h2 className="text-2xl font-bold">{currentCard?.english}</h2>
                  {currentCard?.example_sentence_fijian && (
                    <div className="mt-4 pt-4 border-t border-border text-sm text-left w-full">
                      <p className="font-medium" style={{ color: 'hsl(185, 65%, 32%)' }}>{currentCard.example_sentence_fijian}</p>
                      <p className="text-muted-foreground mt-0.5">{currentCard.example_sentence_english}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {flipped && (
            <div className="flex gap-3 animate-fade-in">
              <Button
                onClick={() => handleAnswer(false)}
                variant="outline"
                className="flex-1 h-12 border-red-200 text-red-600 hover:bg-red-50 hover:border-red-400 gap-2"
              >
                <XCircle className="w-4 h-4" />
                Missed it
              </Button>
              <Button
                onClick={() => handleAnswer(true)}
                className="flex-1 h-12 bg-green-600 hover:bg-green-700 text-white gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Got it!
              </Button>
            </div>
          )}

          {!flipped && (
            <p className="text-center text-xs text-muted-foreground">Tap the card to see the answer</p>
          )}
        </>
      )}
    </div>
  );
}
