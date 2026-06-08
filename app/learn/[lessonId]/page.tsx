'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { supabase, Lesson, VocabWord, xpToLevel } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle, ChevronRight, Trophy, WifiOff } from 'lucide-react';
import { AudioButton } from '@/components/audio-button';
import { cn } from '@/lib/utils';
import Link from 'next/link';

type Phase = 'vocab' | 'quiz' | 'complete';

interface QuizQuestion {
  word: VocabWord;
  options: string[];
  correct: number;
}

const CACHE_KEY_PREFIX = 'vosa_lesson_';

function cacheLesson(lessonId: string, lesson: Lesson, vocab: VocabWord[]) {
  try {
    const existing = JSON.parse(localStorage.getItem('vosa_cached_lessons') || '[]') as string[];
    const updated = [lessonId, ...existing.filter(id => id !== lessonId)].slice(0, 10);
    localStorage.setItem('vosa_cached_lessons', JSON.stringify(updated));
    localStorage.setItem(`${CACHE_KEY_PREFIX}${lessonId}`, JSON.stringify({ lesson, vocab, cachedAt: Date.now() }));
  } catch { /* storage unavailable */ }
}

function loadCachedLesson(lessonId: string): { lesson: Lesson; vocab: VocabWord[] } | null {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${lessonId}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export default function LessonPage({ params }: { params: { lessonId: string } }) {
  const { user, refreshProgress } = useAuth();
  const router = useRouter();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [vocab, setVocab] = useState<VocabWord[]>([]);
  const [phase, setPhase] = useState<Phase>('vocab');
  const [vocabIndex, setVocabIndex] = useState(0);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      // Try cache first for instant load + offline support
      const cached = loadCachedLesson(params.lessonId);
      if (cached) {
        setLesson(cached.lesson);
        setVocab(cached.vocab);
        setQuiz(buildQuiz(cached.vocab));
        setLoading(false);
      }

      if (!navigator.onLine && cached) {
        setIsOffline(true);
        return;
      }

      try {
        const [{ data: lessonData }, { data: vocabData }] = await Promise.all([
          supabase.from('lessons').select('*').eq('id', params.lessonId).single(),
          supabase.from('vocabulary').select('*').eq('lesson_id', params.lessonId),
        ]);
        if (lessonData && vocabData) {
          setLesson(lessonData);
          setVocab(vocabData);
          setQuiz(buildQuiz(vocabData));
          cacheLesson(params.lessonId, lessonData, vocabData);
        }
      } catch {
        if (!cached) setLoading(false);
      }
      setLoading(false);
    };
    load();
  }, [params.lessonId]);

  function buildQuiz(words: VocabWord[]): QuizQuestion[] {
    return words.slice(0, 5).map(word => {
      const others = words.filter(w => w.id !== word.id).sort(() => Math.random() - 0.5).slice(0, 3);
      const options = [...others.map(w => w.english), word.english].sort(() => Math.random() - 0.5);
      return { word, options, correct: options.indexOf(word.english) };
    });
  }

  const handleVocabNext = () => {
    if (vocabIndex < vocab.length - 1) {
      setVocabIndex(vocabIndex + 1);
    } else {
      setPhase('quiz');
    }
  };

  const handleAnswer = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === quiz[quizIndex].correct) {
      setScore(s => s + 1);
    }
  };

  const handleNextQuiz = async () => {
    if (quizIndex < quiz.length - 1) {
      setQuizIndex(quizIndex + 1);
      setSelected(null);
    } else {
      await completeLesson();
      setPhase('complete');
    }
  };

  const completeLesson = async () => {
    if (!user || !lesson) return;

    const [{ data: alreadyDone }] = [
      await supabase.from('completed_lessons').select('id').eq('user_id', user.id).eq('lesson_id', lesson.id).maybeSingle(),
    ];

    if (!alreadyDone) {
      await supabase.from('completed_lessons').insert({ user_id: user.id, lesson_id: lesson.id });

      const xpGain = lesson.xp_reward + (score === quiz.length ? 10 : 0);
      const { data: prog } = await supabase.from('user_progress').select('*').eq('user_id', user.id).single();
      if (prog) {
        const today = new Date().toISOString().split('T')[0];
        const lastDate = prog.last_activity_date;
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        const newStreak = lastDate === yesterday ? prog.current_streak + 1 : lastDate === today ? prog.current_streak : 1;

        await supabase.from('user_progress').update({
          xp: prog.xp + xpGain,
          level: xpToLevel(prog.xp + xpGain),
          lessons_completed: prog.lessons_completed + 1,
          vocab_learned: prog.vocab_learned + vocab.length,
          current_streak: newStreak,
          longest_streak: Math.max(prog.longest_streak, newStreak),
          last_activity_date: today,
        }).eq('user_id', user.id);

        await checkAchievements(prog.lessons_completed + 1, prog.vocab_learned + vocab.length, newStreak, prog.xp + xpGain);
      }
      await refreshProgress();
      toast.success(`+${xpGain} XP earned!`);
    }
  };

  const checkAchievements = async (lessons: number, vocab: number, streak: number, xp: number) => {
    if (!user) return;
    const { data: allAch } = await supabase.from('achievements').select('*');
    const { data: earned } = await supabase.from('user_achievements').select('achievement_id').eq('user_id', user.id);
    const earnedIds = new Set((earned || []).map((e: any) => e.achievement_id));

    for (const ach of (allAch || [])) {
      if (earnedIds.has(ach.id)) continue;
      let shouldEarn = false;
      if (ach.condition_type === 'lessons_completed' && lessons >= ach.condition_value) shouldEarn = true;
      if (ach.condition_type === 'vocab_learned' && vocab >= ach.condition_value) shouldEarn = true;
      if (ach.condition_type === 'streak' && streak >= ach.condition_value) shouldEarn = true;
      if (ach.condition_type === 'xp' && xp >= ach.condition_value) shouldEarn = true;
      if (shouldEarn) {
        await supabase.from('user_achievements').insert({ user_id: user.id, achievement_id: ach.id });
        toast.success(`Achievement unlocked: ${ach.icon} ${ach.title}`);
      }
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!lesson || vocab.length === 0) {
    return <div className="text-center py-12"><p className="text-muted-foreground">Lesson not found.</p></div>;
  }

  const currentWord = vocab[vocabIndex];

  return (
    <div className="max-w-lg mx-auto animate-fade-in">
      {isOffline && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-4 text-amber-700 text-xs">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          Offline — showing cached lesson
        </div>
      )}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/learn">
          <Button variant="ghost" size="icon" className="rounded-xl">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <p className="text-xs text-muted-foreground">{lesson.module_title}</p>
          <h1 className="font-bold">{lesson.title}</h1>
        </div>
        <span className="text-xs text-muted-foreground font-medium">
          {phase === 'vocab' ? `${vocabIndex + 1}/${vocab.length}` : phase === 'quiz' ? `Q${quizIndex + 1}/${quiz.length}` : 'Done'}
        </span>
      </div>

      {/* Progress bar */}
      <div className="progress-bar mb-8">
        <div
          className="progress-bar-fill"
          style={{
            width: phase === 'vocab'
              ? `${((vocabIndex) / (vocab.length + quiz.length)) * 100}%`
              : phase === 'quiz'
              ? `${((vocab.length + quizIndex) / (vocab.length + quiz.length)) * 100}%`
              : '100%'
          }}
        />
      </div>

      {/* Vocab phase */}
      {phase === 'vocab' && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-3xl p-8 text-center shadow-sm">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">{currentWord.category}</p>
            <div className="flex items-center justify-center gap-3 mb-1">
              <h2 className="text-4xl font-bold" style={{ color: 'hsl(185, 65%, 32%)' }}>{currentWord.fijian}</h2>
              <AudioButton audioUrl={currentWord.audio_url} word={currentWord.fijian} size="md" />
            </div>
            {currentWord.pronunciation && (
              <p className="text-muted-foreground text-sm mb-4">/{currentWord.pronunciation}/</p>
            )}
            <div className="h-px bg-border my-5" />
            <p className="text-xl font-semibold">{currentWord.english}</p>
          </div>

          {(currentWord.example_sentence_fijian || currentWord.example_sentence_english) && (
            <div className="bg-secondary/50 rounded-2xl p-4">
              <p className="text-xs text-muted-foreground mb-1">Example</p>
              {currentWord.example_sentence_fijian && (
                <p className="font-medium text-sm" style={{ color: 'hsl(185, 65%, 32%)' }}>{currentWord.example_sentence_fijian}</p>
              )}
              {currentWord.example_sentence_english && (
                <p className="text-muted-foreground text-sm mt-0.5">{currentWord.example_sentence_english}</p>
              )}
            </div>
          )}

          <Button onClick={handleVocabNext} className="w-full bg-ocean-gradient text-white hover:opacity-90 h-12">
            {vocabIndex < vocab.length - 1 ? 'Next word' : 'Start quiz'}
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      )}

      {/* Quiz phase */}
      {phase === 'quiz' && quiz[quizIndex] && (
        <div className="space-y-4">
          <div className="bg-white border border-border rounded-3xl p-6 text-center shadow-sm">
            <p className="text-xs text-muted-foreground mb-2">What does this mean?</p>
            <div className="flex items-center justify-center gap-3">
              <h2 className="text-3xl font-bold" style={{ color: 'hsl(185, 65%, 32%)' }}>{quiz[quizIndex].word.fijian}</h2>
              <AudioButton audioUrl={quiz[quizIndex].word.audio_url} word={quiz[quizIndex].word.fijian} size="sm" />
            </div>
          </div>

          <div className="space-y-2.5">
            {quiz[quizIndex].options.map((opt, idx) => {
              let style = 'border-border bg-white hover:border-primary/40';
              if (selected !== null) {
                if (idx === quiz[quizIndex].correct) style = 'border-green-500 bg-green-50';
                else if (idx === selected) style = 'border-red-400 bg-red-50';
              }
              return (
                <button
                  key={idx}
                  onClick={() => handleAnswer(idx)}
                  className={cn(
                    'w-full text-left px-5 py-3.5 rounded-2xl border-2 transition-all font-medium text-sm',
                    style
                  )}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <Button onClick={handleNextQuiz} className="w-full bg-ocean-gradient text-white hover:opacity-90 h-12">
              {quizIndex < quiz.length - 1 ? 'Next question' : 'Finish lesson'}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          )}
        </div>
      )}

      {/* Complete phase */}
      {phase === 'complete' && (
        <div className="text-center space-y-6 animate-scale-in">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <Trophy className="w-10 h-10 text-green-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold mb-1">Lesson complete!</h2>
            <p className="text-muted-foreground">Quiz score: {score}/{quiz.length}</p>
          </div>
          <div className="bg-white border border-border rounded-2xl p-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Words learned</span>
              <span className="font-semibold">{vocab.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Lesson XP</span>
              <span className="font-semibold">{lesson.xp_reward} XP</span>
            </div>
            {score === quiz.length && (
              <div className="flex justify-between text-green-600">
                <span>Perfect quiz bonus</span>
                <span className="font-semibold">+10 XP</span>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <Link href="/learn" className="flex-1">
              <Button variant="outline" className="w-full h-11">Back to modules</Button>
            </Link>
            <Link href="/dashboard" className="flex-1">
              <Button className="w-full bg-ocean-gradient text-white hover:opacity-90 h-11">Dashboard</Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
