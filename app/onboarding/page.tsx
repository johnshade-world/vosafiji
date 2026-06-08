'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Waves, Map, Heart } from 'lucide-react';

export default function OnboardingPage() {
  const { user, refreshProfile } = useAuth();
  const router = useRouter();
  const [selected, setSelected] = useState<'visitor' | 'heritage' | null>(null);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (!selected || !user) return;
    setLoading(true);

    const { error } = await supabase
      .from('users')
      .update({ user_type: selected })
      .eq('id', user.id);

    if (error) {
      toast.error('Something went wrong. Please try again.');
      setLoading(false);
      return;
    }

    await refreshProfile();
    router.push('/dashboard');
  };

  const options = [
    {
      id: 'visitor' as const,
      icon: Map,
      color: 'bg-ocean-gradient',
      title: 'I am visiting Fiji',
      desc: 'Tourist, volunteer, exchange student, missionary, or traveler preparing for a trip.',
    },
    {
      id: 'heritage' as const,
      icon: Heart,
      color: 'bg-sunset-gradient',
      title: 'I have Fijian heritage',
      desc: 'A member of the Fijian diaspora reconnecting with language, family, and culture.',
    },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg animate-fade-in">
        <div className="flex items-center justify-center gap-2 mb-10">
          <div className="w-9 h-9 bg-ocean-gradient rounded-xl flex items-center justify-center">
            <Waves className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl">Vosa Fiji</span>
        </div>

        <div className="text-center mb-10">
          <h1 className="text-2xl font-bold mb-2">What best describes you?</h1>
          <p className="text-muted-foreground">We'll personalize your learning experience.</p>
        </div>

        <div className="space-y-4 mb-8">
          {options.map(({ id, icon: Icon, color, title, desc }) => (
            <button
              key={id}
              onClick={() => setSelected(id)}
              className={`w-full text-left p-5 rounded-2xl border-2 transition-all duration-200 ${
                selected === id
                  ? 'border-primary bg-primary/5 shadow-md'
                  : 'border-border bg-white hover:border-primary/40 hover:shadow-sm'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-11 h-11 ${color} rounded-xl flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-semibold text-base mb-0.5">{title}</div>
                  <div className="text-muted-foreground text-sm">{desc}</div>
                </div>
                <div className={`ml-auto mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  selected === id ? 'border-primary bg-primary' : 'border-border'
                }`}>
                  {selected === id && <div className="w-2 h-2 bg-white rounded-full" />}
                </div>
              </div>
            </button>
          ))}
        </div>

        <Button
          onClick={handleContinue}
          disabled={!selected || loading}
          className="w-full bg-ocean-gradient text-white hover:opacity-90 h-12 text-base"
        >
          {loading ? 'Setting up...' : 'Continue'}
        </Button>
      </div>
    </div>
  );
}
