'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { supabase, Lesson, xpToLevel, levelProgress } from '@/lib/supabase';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Flame, BookOpen, Star, Trophy, Zap, ChevronRight, CreditCard, MessageCircle } from 'lucide-react';

interface ModuleSummary {
  module_number: number;
  module_title: string;
  total: number;
  completed: number;
}

export default function DashboardPage() {
  const { user, profile, progress } = useAuth();
  const [modules, setModules] = useState<ModuleSummary[]>([]);
  const [achievements, setAchievements] = useState<{ title: string; icon: string; earned_at: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: lessons }, { data: completed }, { data: userAch }] = await Promise.all([
        supabase.from('lessons').select('module_number, module_title').order('module_number'),
        supabase.from('completed_lessons').select('lesson_id').eq('user_id', user.id),
        supabase
          .from('user_achievements')
          .select('earned_at, achievements(title, icon)')
          .eq('user_id', user.id)
          .order('earned_at', { ascending: false })
          .limit(3),
      ]);

      if (lessons) {
        const completedIds = new Set((completed || []).map((c: any) => c.lesson_id));
        const map = new Map<number, ModuleSummary>();
        for (const l of lessons) {
          if (!map.has(l.module_number)) {
            map.set(l.module_number, { module_number: l.module_number, module_title: l.module_title, total: 0, completed: 0 });
          }
          map.get(l.module_number)!.total++;
        }
        setModules(Array.from(map.values()));
      }

      if (userAch) {
        setAchievements(userAch.map((ua: any) => ({
          title: ua.achievements?.title,
          icon: ua.achievements?.icon,
          earned_at: ua.earned_at,
        })));
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Ni sa yadra';
    if (h < 17) return 'Ni sa bula';
    return 'Ni sa moce';
  };

  const name = profile?.full_name || user?.email?.split('@')[0] || 'friend';
  const xp = progress?.xp ?? 0;
  const level = xpToLevel(xp);
  const lvlProgress = levelProgress(xp);
  const streak = progress?.current_streak ?? 0;
  const vocabLearned = progress?.vocab_learned ?? 0;
  const lessonsCompleted = progress?.lessons_completed ?? 0;

  const stats = [
    { icon: Flame, label: 'Day streak', value: streak, color: 'text-orange-500', bg: 'bg-orange-50' },
    { icon: BookOpen, label: 'Lessons done', value: lessonsCompleted, color: 'text-primary', bg: 'bg-primary/10' },
    { icon: Star, label: 'Words learned', value: vocabLearned, color: 'text-amber-500', bg: 'bg-amber-50' },
    { icon: Zap, label: 'Total XP', value: xp, color: 'text-violet-500', bg: 'bg-violet-50' },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <p className="text-muted-foreground text-sm font-medium">{greeting()},</p>
        <h1 className="text-2xl font-bold">{name} 👋</h1>
      </div>

      {/* Level card */}
      <div className="bg-ocean-gradient rounded-2xl p-6 text-white shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-white/70 text-sm">Current level</p>
              <p className="text-3xl font-bold">Level {level}</p>
            </div>
            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
              <Trophy className="w-7 h-7 text-white" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm text-white/70">
              <span>{lvlProgress} XP</span>
              <span>100 XP to Level {level + 1}</span>
            </div>
            <div className="h-2.5 bg-white/20 rounded-full">
              <div
                className="h-full bg-white rounded-full transition-all duration-700"
                style={{ width: `${lvlProgress}%` }}
              />
            </div>
          </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="bg-white rounded-2xl p-4 border border-border shadow-sm">
            <div className={`w-9 h-9 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className={`w-4.5 h-4.5 ${color}`} style={{ width: '18px', height: '18px' }} />
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-muted-foreground text-xs mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="font-semibold mb-3">Quick actions</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <Link href="/learn">
            <div className="bg-white border border-border rounded-2xl p-4 flex items-center gap-3 hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer">
              <div className="w-10 h-10 bg-ocean-gradient rounded-xl flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-medium text-sm">Continue learning</p>
                <p className="text-muted-foreground text-xs">Pick up where you left off</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
            </div>
          </Link>
          <Link href="/flashcards">
            <div className="bg-white border border-border rounded-2xl p-4 flex items-center gap-3 hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer">
              <div className="w-10 h-10 bg-sunset-gradient rounded-xl flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-medium text-sm">Review flashcards</p>
                <p className="text-muted-foreground text-xs">Practice vocabulary</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
            </div>
          </Link>
          <Link href="/tutor">
            <div className="bg-white border border-border rounded-2xl p-4 flex items-center gap-3 hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer">
              <div className="w-10 h-10 bg-tropical-gradient rounded-xl flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-medium text-sm">Chat with Mere</p>
                <p className="text-muted-foreground text-xs">AI Fijian tutor</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
            </div>
          </Link>
        </div>
      </div>

      {/* Recent achievements */}
      {achievements.length > 0 && (
        <div>
          <h2 className="font-semibold mb-3">Recent achievements</h2>
          <div className="space-y-2">
            {achievements.map((ach, i) => (
              <div key={i} className="bg-white border border-border rounded-xl p-3.5 flex items-center gap-3">
                <span className="text-2xl">{ach.icon}</span>
                <span className="font-medium text-sm">{ach.title}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {new Date(ach.earned_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
