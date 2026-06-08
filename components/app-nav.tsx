'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { Waves, LayoutDashboard, BookOpen, CreditCard, MessageCircle, Globe, User, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const navLinks = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/learn', icon: BookOpen, label: 'Learn' },
  { href: '/flashcards', icon: CreditCard, label: 'Flashcards' },
  { href: '/tutor', icon: MessageCircle, label: 'Tutor' },
  { href: '/culture', icon: Globe, label: 'Culture' },
];

export function AppNav() {
  const pathname = usePathname();
  const { user, profile, progress, signOut } = useAuth();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col fixed left-0 top-0 h-screen w-56 bg-white border-r border-border z-30">
        {/* Masi stripe at top of sidebar */}
        <div className="masi-stripe-teal" />
        <div className="flex flex-col flex-1 p-4 overflow-y-auto">
        <Link href="/dashboard" className="flex items-center gap-2 px-2 mb-8">
          <div className="w-8 h-8 bg-ocean-gradient rounded-lg flex items-center justify-center">
            <Waves className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-base">Vosa Fiji</span>
        </Link>

        <nav className="flex-1 space-y-1">
          {navLinks.map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>

        {progress && (
          <div className="px-3 py-3 bg-muted/50 rounded-xl mb-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-muted-foreground">Level {progress.level}</span>
              <span className="text-xs text-muted-foreground">{progress.xp % 100}/100 XP</span>
            </div>
            <div className="progress-bar">
              <div className="progress-bar-fill" style={{ width: `${progress.xp % 100}%` }} />
            </div>
          </div>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-muted transition-colors w-full text-left">
            <div className="w-7 h-7 bg-ocean-gradient rounded-full flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-medium truncate text-foreground text-sm">
              {profile?.full_name || user?.email?.split('@')[0] || 'You'}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem asChild>
              <Link href="/profile" className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut} className="text-destructive">
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
        {/* Masi stripe at bottom of sidebar */}
        <div className="masi-stripe-teal" />
      </aside>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-border z-30 pb-safe">
        {/* Masi stripe along top of mobile nav */}
        <div className="masi-stripe-teal" />
        <div className="flex items-center justify-around px-2 pt-1">
          {navLinks.map(({ href, icon: Icon, label }) => {
            const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-medium transition-colors',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <Icon className={cn('w-5 h-5', active && 'scale-110')} />
                <span className="text-[10px]">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
