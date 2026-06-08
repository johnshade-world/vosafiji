import Link from 'next/link';
import { Waves, WifiOff, BookOpen, CreditCard } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
          <WifiOff className="w-9 h-9 text-muted-foreground" />
        </div>

        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="w-7 h-7 bg-ocean-gradient rounded-lg flex items-center justify-center">
            <Waves className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-lg">Vosa Fiji</span>
        </div>

        <h1 className="text-xl font-bold mb-2">You're offline</h1>
        <p className="text-muted-foreground text-sm leading-relaxed mb-8">
          No internet connection right now. Previously visited lessons and flashcards are still available.
        </p>

        <div className="space-y-3">
          <Link href="/learn">
            <div className="flex items-center gap-3 p-4 bg-white border border-border rounded-2xl hover:shadow-sm transition-shadow cursor-pointer">
              <div className="w-9 h-9 bg-ocean-gradient rounded-xl flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <div className="text-left">
                <p className="font-medium text-sm">Cached Lessons</p>
                <p className="text-muted-foreground text-xs">Lessons you've visited recently</p>
              </div>
            </div>
          </Link>

          <Link href="/flashcards">
            <div className="flex items-center gap-3 p-4 bg-white border border-border rounded-2xl hover:shadow-sm transition-shadow cursor-pointer">
              <div className="w-9 h-9 bg-sunset-gradient rounded-xl flex items-center justify-center">
                <CreditCard className="w-4 h-4 text-white" />
              </div>
              <div className="text-left">
                <p className="font-medium text-sm">Flashcard Review</p>
                <p className="text-muted-foreground text-xs">Practice with cached vocabulary</p>
              </div>
            </div>
          </Link>
        </div>

        <p className="text-xs text-muted-foreground mt-8">
          You'll reconnect automatically when your connection is restored.
        </p>
      </div>
    </div>
  );
}
