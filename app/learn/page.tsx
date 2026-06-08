'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { supabase, Lesson } from '@/lib/supabase';
import Link from 'next/link';
import { CheckCircle, Lock, ChevronRight, BookOpen, GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModuleGroup {
  module_number: number;
  module_title: string;
  lessons: (Lesson & { completed: boolean })[];
}

const MODULE_COLORS: Record<number, string> = {
  1: 'bg-ocean-gradient',
  2: 'bg-sunset-gradient',
  3: 'bg-tropical-gradient',
  4: 'bg-gradient-to-br from-amber-500 to-orange-500',
  5: 'bg-gradient-to-br from-rose-500 to-pink-500',
};

export default function LearnPage() {
  const { user } = useAuth();
  const [modules, setModules] = useState<ModuleGroup[]>([]);
  const [grammarDone, setGrammarDone] = useState<Record<number, { done: number; total: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: lessons }, { data: completed }, { data: grammarExs }, { data: grammarComp }] = await Promise.all([
        supabase.from('lessons').select('*').order('module_number').order('lesson_number'),
        supabase.from('completed_lessons').select('lesson_id').eq('user_id', user.id),
        supabase.from('grammar_exercises').select('id, module_number'),
        supabase.from('completed_grammar').select('exercise_id').eq('user_id', user.id),
      ]);

      if (!lessons) return;
      const completedIds = new Set((completed || []).map((c: any) => c.lesson_id));

      const map = new Map<number, ModuleGroup>();
      for (const lesson of lessons) {
        if (!map.has(lesson.module_number)) {
          map.set(lesson.module_number, {
            module_number: lesson.module_number,
            module_title: lesson.module_title,
            lessons: [],
          });
        }
        map.get(lesson.module_number)!.lessons.push({
          ...lesson,
          completed: completedIds.has(lesson.id),
        });
      }

      // Grammar completion counts per module
      if (grammarExs && grammarComp) {
        const doneIds = new Set(grammarComp.map((g: any) => g.exercise_id));
        const counts: Record<number, { done: number; total: number }> = {};
        for (const ex of grammarExs) {
          if (!counts[ex.module_number]) counts[ex.module_number] = { done: 0, total: 0 };
          counts[ex.module_number].total++;
          if (doneIds.has(ex.id)) counts[ex.module_number].done++;
        }
        setGrammarDone(counts);
      }

      setModules(Array.from(map.values()));
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-40 bg-muted rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Learn</h1>
        <p className="text-muted-foreground mt-1">5 modules · 10 lessons · grammar exercises</p>
      </div>

      <div className="space-y-6">
        {modules.map(({ module_number, module_title, lessons }) => {
          const completedCount = lessons.filter(l => l.completed).length;
          const allDone = completedCount === lessons.length;
          const colorClass = MODULE_COLORS[module_number] || 'bg-ocean-gradient';
          const grammar = grammarDone[module_number] ?? { done: 0, total: 0 };
          const grammarAllDone = grammar.total > 0 && grammar.done === grammar.total;

          return (
            <div key={module_number} className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
              {/* Module header */}
              <div className={`${colorClass} p-5 text-white`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white/70 text-xs font-medium uppercase tracking-wide">Module {module_number}</p>
                    <h2 className="font-bold text-lg">{module_title}</h2>
                  </div>
                  <div className="text-right">
                    <p className="text-white/70 text-xs">{completedCount}/{lessons.length} lessons</p>
                    {allDone && grammar.total > 0 && grammarAllDone && (
                      <p className="text-xs font-medium">All complete!</p>
                    )}
                  </div>
                </div>
                <div className="h-1.5 bg-white/20 rounded-full mt-3">
                  <div
                    className="h-full bg-white rounded-full transition-all"
                    style={{ width: `${(completedCount / lessons.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Lesson rows */}
              <div className="divide-y divide-border">
                {lessons.map((lesson, idx) => {
                  const isLocked = idx > 0 && !lessons[idx - 1].completed;
                  return (
                    <Link
                      key={lesson.id}
                      href={isLocked ? '#' : `/learn/${lesson.id}`}
                      className={cn(
                        'flex items-center gap-4 px-5 py-4 transition-colors',
                        isLocked ? 'opacity-50 cursor-not-allowed' : 'hover:bg-muted/50 cursor-pointer'
                      )}
                      onClick={isLocked ? (e) => e.preventDefault() : undefined}
                    >
                      <div className={cn(
                        'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
                        lesson.completed ? 'bg-green-100' : isLocked ? 'bg-muted' : 'bg-primary/10'
                      )}>
                        {lesson.completed ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : isLocked ? (
                          <Lock className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <BookOpen className="w-4 h-4 text-primary" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm">{lesson.title}</p>
                        <p className="text-muted-foreground text-xs mt-0.5">{lesson.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground font-medium">{lesson.xp_reward} XP</span>
                        {!isLocked && <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                      </div>
                    </Link>
                  );
                })}

                {/* Grammar exercises row */}
                {grammar.total > 0 && (
                  <Link
                    href={`/learn/grammar/${module_number}`}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  >
                    <div className={cn(
                      'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
                      grammarAllDone ? 'bg-green-100' : 'bg-amber-50'
                    )}>
                      {grammarAllDone ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <GraduationCap className="w-4 h-4 text-amber-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">Grammar &amp; Syntax</p>
                      <p className="text-muted-foreground text-xs mt-0.5">
                        {grammar.done}/{grammar.total} exercises completed
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground font-medium">{grammar.total * 5} XP</span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
