'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Waves, BookOpen, MessageCircle, Star, Users, Map, Volume2, Zap, ChevronRight, Check } from 'lucide-react';

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.push('/dashboard');
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const features = [
    { icon: BookOpen, color: 'bg-primary', label: 'Learn', title: '5 Core Modules', desc: 'Greetings, Family, Food, Transport, Village Life — structured lessons in the order you need them.' },
    { icon: Volume2, color: 'bg-sky-500', label: 'Listen', title: 'Native Audio', desc: 'Every word has a clear pronunciation recording. Tap to hear it before you speak it.' },
    { icon: MessageCircle, color: 'bg-teal-600', label: 'Practice', title: 'AI Tutor Mere', desc: 'Mere is your personal Fijian tutor. Ask questions in English, practice phrases, get instant feedback.' },
    { icon: Star, color: 'bg-amber-500', label: 'Review', title: 'Spaced Repetition', desc: 'Flashcards surface vocabulary at the right moment so words actually stick long-term.' },
    { icon: Zap, color: 'bg-orange-500', label: 'Progress', title: 'XP & Streaks', desc: 'Earn points, keep daily streaks, and unlock achievements as you advance through the language.' },
    { icon: Map, color: 'bg-emerald-600', label: 'Culture', title: 'Culture Corner', desc: 'Short reads on kava ceremonies, village etiquette, rugby culture, and Fijian family life.' },
  ];

  return (
    <div className="min-h-screen bg-background">

      {/* ── Nav ──────────────────────────────────────────────── */}
      <nav className="border-b border-border bg-white/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-ocean-gradient rounded-lg flex items-center justify-center shadow-sm">
              <Waves className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base text-foreground tracking-tight">Vosa Fiji</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/auth/login">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">Sign in</Button>
            </Link>
            <Link href="/auth/signup">
              <Button size="sm" className="bg-primary text-white hover:bg-primary/90">Get started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="bg-white border-b border-border">
        <div className="max-w-3xl mx-auto px-6 pt-20 pb-24 text-center">
          <div className="inline-flex items-center gap-2 bg-primary/8 text-primary border border-primary/20 rounded-full px-4 py-1.5 text-sm font-medium mb-8">
            <span className="w-2 h-2 rounded-full bg-primary inline-block" />
            Free to start — no credit card needed
          </div>
          <h1 className="font-serif text-5xl sm:text-6xl font-bold text-foreground leading-[1.1] mb-6 tracking-tight">
            Learn to speak<br />
            <span className="text-primary">Fijian</span> with confidence
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed">
            Conversational Bauan Fijian — the practical words and phrases you actually need,
            taught the way locals speak them.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/auth/signup">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-white px-8 h-12 text-base font-semibold shadow-md shadow-primary/20">
                Start learning free
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
            <Link href="/auth/login">
              <Button size="lg" variant="outline" className="h-12 px-8 text-base border-border text-foreground">
                Sign in
              </Button>
            </Link>
          </div>
          <div className="flex items-center justify-center gap-6 mt-10 text-sm text-muted-foreground">
            {['10 lessons', 'Audio pronunciation', 'AI tutor'].map(item => (
              <span key={item} className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-primary" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Who it's for ─────────────────────────────────────── */}
      <section className="py-20 px-6 bg-background">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-serif text-3xl font-bold text-foreground mb-3">Made for you</h2>
            <p className="text-muted-foreground">Whether you're arriving in Fiji or reconnecting with your roots</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl p-7 border border-border shadow-sm">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center mb-5">
                <Map className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-serif text-xl font-semibold mb-2">Visiting Fiji</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Tourists, volunteers, exchange students, and missionaries. Learn what you
                need before you land — greetings, directions, and cultural respect.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-7 border border-border shadow-sm">
              <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center mb-5">
                <Users className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="font-serif text-xl font-semibold mb-2">Fijian Heritage</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Members of the Fijian diaspora who grew up overseas and want to reconnect
                with their language, family, and culture. Reclaim what's yours.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section className="py-20 px-6 bg-secondary/30 border-y border-border">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-serif text-3xl font-bold text-foreground mb-3">Everything in one place</h2>
            <p className="text-muted-foreground">All the tools to go from zero to conversational</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map(({ icon: Icon, color, label, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-5 border border-border shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-8 h-8 ${color} rounded-lg flex items-center justify-center shrink-0`}>
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</span>
                </div>
                <h3 className="font-semibold text-sm mb-1.5">{title}</h3>
                <p className="text-muted-foreground text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bula callout ─────────────────────────────────────── */}
      <section className="py-20 px-6 bg-primary">
        <div className="max-w-2xl mx-auto text-center">
          <p className="font-serif text-6xl font-bold text-white mb-3 tracking-wide">Bula!</p>
          <p className="text-white/70 text-base mb-10">
            <em>Hello · Life · Health · Welcome</em>
            <br />
            <span className="text-sm mt-1 block">The first word every Fijian will greet you with</span>
          </p>
          <Link href="/auth/signup">
            <Button size="lg" className="bg-white text-primary hover:bg-white/90 h-12 px-10 text-base font-semibold shadow-lg">
              Start learning free
            </Button>
          </Link>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="py-8 px-6 text-center bg-background border-t border-border">
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <div className="w-6 h-6 bg-ocean-gradient rounded-md flex items-center justify-center">
            <Waves className="w-3 h-3 text-white" />
          </div>
          <span className="font-bold text-sm text-foreground">Vosa Fiji</span>
        </div>
        <p className="text-muted-foreground text-xs">Learn Conversational Fijian</p>
      </footer>
    </div>
  );
}
