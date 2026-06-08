import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserType = 'visitor' | 'heritage';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  user_type: UserType | null;
  avatar_url: string | null;
  created_at: string;
}

export interface UserProgress {
  id: string;
  user_id: string;
  xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string;
  vocab_learned: number;
  lessons_completed: number;
}

export interface Lesson {
  id: string;
  module_number: number;
  module_title: string;
  lesson_number: number;
  title: string;
  description: string;
  xp_reward: number;
}

export interface VocabWord {
  id: string;
  lesson_id: string;
  fijian: string;
  english: string;
  pronunciation: string | null;
  example_sentence_fijian: string | null;
  example_sentence_english: string | null;
  category: string | null;
  audio_url: string | null;
}

export interface Flashcard {
  id: string;
  vocabulary_id: string;
  fijian: string;
  english: string;
  example_sentence_fijian: string | null;
  example_sentence_english: string | null;
  audio_url: string | null;
}

export interface Review {
  id: string;
  user_id: string;
  flashcard_id: string;
  correct_count: number;
  incorrect_count: number;
  last_reviewed_at: string;
  next_review_at: string;
  ease_factor: number;
  interval_days: number;
}

export interface Achievement {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  condition_type: string;
  condition_value: number;
}

export interface CultureArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  image_url: string | null;
  reading_time_minutes: number;
}

export interface GrammarExercise {
  id: string;
  module_number: number;
  display_order: number;
  type: 'mcq' | 'fill_blank' | 'reorder';
  rule_title: string;
  rule_explanation: string;
  question: string;
  options: string[] | null;
  answer: string | number | string[];
  xp_reward: number;
}

export function xpToLevel(xp: number): number {
  return Math.floor(xp / 100) + 1;
}

export function levelProgress(xp: number): number {
  return xp % 100;
}
