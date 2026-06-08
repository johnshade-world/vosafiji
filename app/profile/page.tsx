'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { supabase, xpToLevel, levelProgress } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { User, Flame, Star, BookOpen, Zap, Trophy, LogOut } from 'lucide-react';

interface Achievement {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  earned: boolean;
  earned_at?: string;
}

export default function ProfilePage() {
  const { user, profile, progress, signOut, refreshProfile, refreshProgress } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [saving, setSaving] = useState(false);
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  useEffect(() => {
    if (profile?.full_name) setFullName(profile.full_name);
  }, [profile?.full_name]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: all }, { data: earned }] = await Promise.all([
        supabase.from('achievements').select('*').order('condition_value'),
        supabase.from('user_achievements').select('achievement_id, earned_at').eq('user_id', user.id),
      ]);
      const earnedMap = new Map((earned || []).map((e: any) => [e.achievement_id, e.earned_at]));
      setAchievements((all || []).map((a: any) => ({
        ...a,
        earned: earnedMap.has(a.id),
        earned_at: earnedMap.get(a.id),
      })));
    };
    load();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from('users').update({ full_name: fullName }).eq('id', user.id);
    if (error) {
      toast.error('Failed to save changes');
    } else {
      await refreshProfile();
      toast.success('Profile updated');
    }
    setSaving(false);
  };

  const xp = progress?.xp ?? 0;
  const level = xpToLevel(xp);
  const lvlProgress = levelProgress(xp);

  return (
    <div className="space-y-8 animate-fade-in max-w-lg mx-auto">
      <h1 className="text-2xl font-bold">Profile</h1>

      {/* Stats */}
      <div className="bg-ocean-gradient rounded-2xl p-5 text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
            <User className="w-7 h-7 text-white" />
          </div>
          <div>
            <p className="font-bold text-lg">{profile?.full_name || user?.email?.split('@')[0] || 'Learner'}</p>
            <p className="text-white/70 text-sm">Level {level} · {xp} XP total</p>
          </div>
        </div>
        <div className="h-1.5 bg-white/20 rounded-full">
          <div className="h-full bg-white rounded-full transition-all" style={{ width: `${lvlProgress}%` }} />
        </div>
        <p className="text-white/60 text-xs mt-1">{lvlProgress}/100 XP to Level {level + 1}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Flame, label: 'Day streak', value: progress?.current_streak ?? 0, color: 'text-orange-500', bg: 'bg-orange-50' },
          { icon: BookOpen, label: 'Lessons done', value: progress?.lessons_completed ?? 0, color: 'text-primary', bg: 'bg-primary/10' },
          { icon: Star, label: 'Words learned', value: progress?.vocab_learned ?? 0, color: 'text-amber-500', bg: 'bg-amber-50' },
          { icon: Zap, label: 'Best streak', value: progress?.longest_streak ?? 0, color: 'text-violet-500', bg: 'bg-violet-50' },
        ].map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="bg-white border border-border rounded-2xl p-4">
            <div className={`w-8 h-8 ${bg} rounded-xl flex items-center justify-center mb-2`}>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <p className="text-xl font-bold">{value}</p>
            <p className="text-muted-foreground text-xs">{label}</p>
          </div>
        ))}
      </div>

      {/* Edit profile */}
      <div className="bg-white border border-border rounded-2xl p-5 space-y-4">
        <h2 className="font-semibold">Edit profile</h2>
        <div className="space-y-1.5">
          <Label>Display name</Label>
          <Input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name" />
        </div>
        <div className="space-y-1.5">
          <Label>Email</Label>
          <Input value={user?.email || ''} disabled className="text-muted-foreground" />
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-ocean-gradient text-white hover:opacity-90">
          {saving ? 'Saving...' : 'Save changes'}
        </Button>
      </div>

      {/* Achievements */}
      <div className="space-y-3">
        <h2 className="font-semibold flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" />
          Achievements
        </h2>
        <div className="grid grid-cols-1 gap-2">
          {achievements.map(ach => (
            <div
              key={ach.id}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${
                ach.earned ? 'bg-white border-border' : 'bg-muted/50 border-transparent opacity-50'
              }`}
            >
              <span className={`text-2xl ${!ach.earned && 'grayscale'}`}>{ach.icon}</span>
              <div className="flex-1">
                <p className={`font-medium text-sm ${!ach.earned && 'text-muted-foreground'}`}>{ach.title}</p>
                <p className="text-xs text-muted-foreground">{ach.description}</p>
              </div>
              {ach.earned && (
                <span className="text-xs text-green-600 font-medium">Earned</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Sign out */}
      <Button
        onClick={signOut}
        variant="outline"
        className="w-full gap-2 text-destructive border-destructive/30 hover:bg-destructive/5"
      >
        <LogOut className="w-4 h-4" />
        Sign out
      </Button>
    </div>
  );
}
