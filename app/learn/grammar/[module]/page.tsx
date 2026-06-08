'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { supabase, GrammarExercise, xpToLevel } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, BookOpen, ChevronRight, Trophy, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const MODULE_TITLES: Record<number, string> = {
  1: 'Greetings',
  2: 'Family',
  3: 'Food',
  4: 'Transport',
  5: 'Village Life',
};

const MODULE_COLORS: Record<number, string> = {
  1: 'bg-ocean-gradient',
  2: 'bg-sunset-gradient',
  3: 'bg-tropical-gradient',
  4: 'bg-gradient-to-br from-amber-500 to-orange-500',
  5: 'bg-gradient-to-br from-rose-500 to-pink-500',
};

type Phase = 'intro' | 'exercise' | 'complete';

export default function GrammarPage({ params }: { params: { module: string } }) {
  const moduleNum = parseInt(params.module, 10);
  const { user, refreshProgress } = useAuth();
  const router = useRouter();

  const [exercises, setExercises] = useState<GrammarExercise[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);

  // Per-exercise state
  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [fillInput, setFillInput] = useState('');
  const [fillSubmitted, setFillSubmitted] = useState(false);
  const [reorderTokens, setReorderTokens] = useState<string[]>([]);
  const [reorderAnswer, setReorderAnswer] = useState<string[]>([]);
  const [reorderSubmitted, setReorderSubmitted] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: exData }, { data: doneData }] = await Promise.all([
        supabase.from('grammar_exercises').select('*').eq('module_number', moduleNum).order('display_order'),
        supabase.from('completed_grammar').select('exercise_id').eq('user_id', user.id),
      ]);
      if (exData) setExercises(exData);
      if (doneData) setCompletedIds(new Set(doneData.map((d: any) => d.exercise_id)));
      setLoading(false);
    };
    load();
  }, [user, moduleNum]);

  const currentEx = exercises[index];

  function resetExerciseState() {
    setSelectedMcq(null);
    setFillInput('');
    setFillSubmitted(false);
    setReorderSubmitted(false);
    if (exercises[index + 1]) {
      const next = exercises[index + 1];
      if (next.type === 'reorder') {
        setReorderTokens([...(next.options as string[])]);
        setReorderAnswer([]);
      }
    }
  }

  useEffect(() => {
    if (currentEx?.type === 'reorder' && currentEx.options) {
      setReorderTokens([...(currentEx.options as string[])]);
      setReorderAnswer([]);
    }
  }, [index, currentEx?.id]);

  const isCorrectMcq = selectedMcq !== null &&
    selectedMcq === parseInt(String(currentEx?.answer), 10);

  const isCorrectFill = fillInput.trim().toLowerCase() ===
    String(currentEx?.answer).replace(/^"|"$/g, '').toLowerCase();

  const isCorrectReorder = JSON.stringify(reorderAnswer) ===
    JSON.stringify(currentEx?.answer as string[]);

  async function markComplete(ex: GrammarExercise) {
    if (!user || completedIds.has(ex.id)) return;
    await supabase.from('completed_grammar').insert({ user_id: user.id, exercise_id: ex.id });
    setCompletedIds(prev => { const next = new Set(Array.from(prev)); next.add(ex.id); return next; });
    setXpEarned(prev => prev + ex.xp_reward);

    const { data: prog } = await supabase.from('user_progress').select('*').eq('user_id', user.id).single();
    if (prog) {
      await supabase.from('user_progress').update({
        xp: prog.xp + ex.xp_reward,
        level: xpToLevel(prog.xp + ex.xp_reward),
      }).eq('user_id', user.id);
      await refreshProgress();
    }
  }

  async function handleNext() {
    const isCorrect =
      currentEx.type === 'mcq' ? isCorrectMcq :
      currentEx.type === 'fill_blank' ? isCorrectFill :
      isCorrectReorder;

    if (isCorrect) {
      await markComplete(currentEx);
      toast.success(`+${currentEx.xp_reward} XP`);
    }

    if (index < exercises.length - 1) {
      setIndex(i => i + 1);
      resetExerciseState();
    } else {
      setPhase('complete');
    }
  }

  function moveToAnswer(token: string, srcIdx: number) {
    setReorderTokens(prev => prev.filter((_, i) => i !== srcIdx));
    setReorderAnswer(prev => [...prev, token]);
  }

  function removeFromAnswer(token: string, ansIdx: number) {
    setReorderAnswer(prev => prev.filter((_, i) => i !== ansIdx));
    setReorderTokens(prev => [...prev, token]);
  }

  function handleSubmitReorder() {
    setReorderSubmitted(true);
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!exercises.length) {
    return <div className="text-center py-12"><p className="text-muted-foreground">No grammar exercises for this module yet.</p></div>;
  }

  const colorClass = MODULE_COLORS[moduleNum] || 'bg-ocean-gradient';
  const moduleTitle = MODULE_TITLES[moduleNum] || `Module ${moduleNum}`;
  const newCount = exercises.filter(e => !completedIds.has(e.id)).length;

  // ── Intro phase ────────────────────────────────────────────
  if (phase === 'intro') {
    return (
      <div className="max-w-lg mx-auto animate-fade-in">
        <Link href="/learn">
          <Button variant="ghost" size="sm" className="mb-6 gap-2 -ml-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Learn
          </Button>
        </Link>

        <div className={`${colorClass} rounded-2xl p-7 text-white mb-6`}>
          <p className="text-white/70 text-xs font-medium uppercase tracking-wide mb-1">Module {moduleNum}</p>
          <h1 className="text-2xl font-bold mb-1">{moduleTitle}</h1>
          <p className="text-white/80 text-sm">Grammar &amp; Syntax</p>
        </div>

        <div className="bg-white border border-border rounded-2xl p-6 mb-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
              <BookOpen className="w-4.5 h-4.5 text-primary" style={{ width: 18, height: 18 }} />
            </div>
            <div>
              <p className="font-semibold text-sm">{exercises.length} exercises</p>
              <p className="text-muted-foreground text-xs">{newCount} not yet completed · {exercises[0]?.xp_reward} XP each</p>
            </div>
          </div>
          <div className="h-px bg-border" />
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>You will encounter three exercise types:</p>
            <ul className="space-y-1 ml-2">
              <li className="flex gap-2"><span className="text-primary font-medium">MCQ</span> — choose the grammatically correct option</li>
              <li className="flex gap-2"><span className="text-amber-600 font-medium">Fill in blank</span> — type the correct word or particle</li>
              <li className="flex gap-2"><span className="text-teal-600 font-medium">Reorder</span> — tap tokens to build the correct sentence</li>
            </ul>
          </div>
        </div>

        <Button onClick={() => setPhase('exercise')} className="w-full bg-ocean-gradient text-white hover:opacity-90 h-12 text-base font-semibold">
          Start exercises
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    );
  }

  // ── Complete phase ─────────────────────────────────────────
  if (phase === 'complete') {
    return (
      <div className="max-w-lg mx-auto text-center space-y-6 animate-scale-in">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
          <Trophy className="w-10 h-10 text-green-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-1">Section complete!</h2>
          <p className="text-muted-foreground">Module {moduleNum} — Grammar &amp; Syntax</p>
        </div>
        <div className="bg-white border border-border rounded-2xl p-5 space-y-3 text-sm text-left">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Exercises completed</span>
            <span className="font-semibold">{exercises.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">XP earned this session</span>
            <span className="font-semibold text-primary">+{xpEarned} XP</span>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 h-11"
            onClick={() => { setPhase('exercise'); setIndex(0); setXpEarned(0); resetExerciseState(); }}>
            <RotateCcw className="w-4 h-4 mr-1.5" />
            Retry all
          </Button>
          <Link href="/learn" className="flex-1">
            <Button className="w-full bg-ocean-gradient text-white hover:opacity-90 h-11">Back to modules</Button>
          </Link>
        </div>
      </div>
    );
  }

  // ── Exercise phase ─────────────────────────────────────────
  const answered =
    currentEx.type === 'mcq' ? selectedMcq !== null :
    currentEx.type === 'fill_blank' ? fillSubmitted :
    reorderSubmitted;

  const correct =
    currentEx.type === 'mcq' ? isCorrectMcq :
    currentEx.type === 'fill_blank' ? isCorrectFill :
    isCorrectReorder;

  const TYPE_LABELS: Record<string, { label: string; color: string }> = {
    mcq:        { label: 'Multiple choice', color: 'text-primary bg-primary/8' },
    fill_blank: { label: 'Fill in the blank', color: 'text-amber-700 bg-amber-50' },
    reorder:    { label: 'Sentence builder', color: 'text-teal-700 bg-teal-50' },
  };
  const typeInfo = TYPE_LABELS[currentEx.type];

  return (
    <div className="max-w-lg mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/learn">
          <Button variant="ghost" size="icon" className="rounded-xl">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <p className="text-xs text-muted-foreground">Module {moduleNum} · Grammar</p>
          <p className="text-sm font-semibold">{currentEx.rule_title}</p>
        </div>
        <span className="text-xs text-muted-foreground font-medium">{index + 1}/{exercises.length}</span>
      </div>

      {/* Progress */}
      <div className="progress-bar mb-6">
        <div className="progress-bar-fill" style={{ width: `${((index) / exercises.length) * 100}%` }} />
      </div>

      {/* Rule card */}
      <div className="bg-secondary/40 border border-border rounded-2xl p-5 mb-4">
        <div className="flex items-start gap-2 mb-2">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${typeInfo.color}`}>{typeInfo.label}</span>
        </div>
        <h3 className="font-bold text-sm mb-1">{currentEx.rule_title}</h3>
        <p className="text-muted-foreground text-xs leading-relaxed">{currentEx.rule_explanation}</p>
      </div>

      {/* Question */}
      <div className="bg-white border border-border rounded-2xl p-5 mb-4 shadow-sm">
        <p className="font-semibold text-sm mb-4">{currentEx.question}</p>

        {/* MCQ */}
        {currentEx.type === 'mcq' && (currentEx.options as string[]).map((opt, i) => {
          let style = 'border-border bg-white hover:border-primary/40';
          if (selectedMcq !== null) {
            const correctIdx = parseInt(String(currentEx.answer), 10);
            if (i === correctIdx) style = 'border-green-500 bg-green-50';
            else if (i === selectedMcq) style = 'border-red-400 bg-red-50';
          }
          return (
            <button key={i}
              onClick={() => selectedMcq === null && setSelectedMcq(i)}
              className={cn('w-full text-left px-4 py-3 rounded-xl border-2 transition-all text-sm mb-2 font-medium', style)}
            >
              {opt}
            </button>
          );
        })}

        {/* Fill blank */}
        {currentEx.type === 'fill_blank' && (
          <div className="space-y-3">
            <input
              type="text"
              value={fillInput}
              onChange={e => !fillSubmitted && setFillInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && fillInput.trim() && !fillSubmitted && setFillSubmitted(true)}
              placeholder="Type your answer..."
              className={cn(
                'w-full px-4 py-3 rounded-xl border-2 text-sm font-medium outline-none transition-all',
                !fillSubmitted ? 'border-border focus:border-primary' :
                isCorrectFill ? 'border-green-500 bg-green-50' : 'border-red-400 bg-red-50'
              )}
            />
            {!fillSubmitted && (
              <Button onClick={() => fillInput.trim() && setFillSubmitted(true)}
                className="w-full bg-primary text-white h-10">
                Check answer
              </Button>
            )}
            {fillSubmitted && !isCorrectFill && (
              <p className="text-sm text-muted-foreground">
                Correct answer: <span className="font-semibold text-foreground">{String(currentEx.answer).replace(/^"|"$/g, '')}</span>
              </p>
            )}
          </div>
        )}

        {/* Reorder */}
        {currentEx.type === 'reorder' && (
          <div className="space-y-4">
            {/* Answer slot */}
            <div className="min-h-12 bg-secondary/40 rounded-xl border-2 border-dashed border-border p-2 flex flex-wrap gap-2">
              {reorderAnswer.length === 0 && (
                <p className="text-muted-foreground text-xs self-center px-1">Tap tokens below to build the sentence</p>
              )}
              {reorderAnswer.map((token, i) => (
                <button key={i}
                  disabled={reorderSubmitted}
                  onClick={() => !reorderSubmitted && removeFromAnswer(token, i)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium border transition-all',
                    reorderSubmitted
                      ? isCorrectReorder ? 'bg-green-100 border-green-400 text-green-800' : 'bg-red-50 border-red-400 text-red-700'
                      : 'bg-white border-primary/40 text-foreground hover:bg-primary/5'
                  )}
                >
                  {token}
                </button>
              ))}
            </div>

            {/* Token bank */}
            <div className="flex flex-wrap gap-2">
              {reorderTokens.map((token, i) => (
                <button key={i}
                  disabled={reorderSubmitted}
                  onClick={() => !reorderSubmitted && moveToAnswer(token, i)}
                  className="px-3 py-1.5 bg-white border border-border rounded-lg text-sm font-medium hover:border-primary/50 transition-all disabled:opacity-50"
                >
                  {token}
                </button>
              ))}
            </div>

            {!reorderSubmitted && reorderAnswer.length > 0 && (
              <Button onClick={handleSubmitReorder} className="w-full bg-primary text-white h-10">
                Check order
              </Button>
            )}
            {reorderSubmitted && !isCorrectReorder && (
              <p className="text-sm text-muted-foreground">
                Correct order: <span className="font-semibold text-foreground">{(currentEx.answer as string[]).join(' → ')}</span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Feedback + Next */}
      {answered && (
        <div className={cn(
          'rounded-2xl p-4 mb-4 text-sm font-medium',
          correct ? 'bg-green-50 border border-green-200 text-green-800' : 'bg-red-50 border border-red-200 text-red-800'
        )}>
          {correct ? 'Correct!' : 'Not quite — review the rule above and try the next one.'}
        </div>
      )}

      <Button
        onClick={handleNext}
        disabled={!answered}
        className="w-full bg-ocean-gradient text-white hover:opacity-90 h-12 disabled:opacity-30"
      >
        {index < exercises.length - 1 ? 'Next exercise' : 'Finish'}
        <ChevronRight className="w-4 h-4 ml-1" />
      </Button>
    </div>
  );
}
