
-- Users profile table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  user_type TEXT CHECK (user_type IN ('visitor', 'heritage')) DEFAULT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_user" ON public.users FOR SELECT
  TO authenticated USING (auth.uid() = id);
CREATE POLICY "insert_own_user" ON public.users FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "update_own_user" ON public.users FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "delete_own_user" ON public.users FOR DELETE
  TO authenticated USING (auth.uid() = id);

-- Lessons table
CREATE TABLE IF NOT EXISTS public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_number INTEGER NOT NULL,
  module_title TEXT NOT NULL,
  lesson_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  content JSONB DEFAULT '{}',
  xp_reward INTEGER DEFAULT 20,
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_lessons_all" ON public.lessons FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_lessons_admin" ON public.lessons FOR INSERT
  TO authenticated WITH CHECK (false);
CREATE POLICY "update_lessons_admin" ON public.lessons FOR UPDATE
  TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "delete_lessons_admin" ON public.lessons FOR DELETE
  TO authenticated USING (false);

-- Vocabulary table
CREATE TABLE IF NOT EXISTS public.vocabulary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
  fijian TEXT NOT NULL,
  english TEXT NOT NULL,
  pronunciation TEXT,
  example_sentence_fijian TEXT,
  example_sentence_english TEXT,
  category TEXT,
  audio_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_vocab_all" ON public.vocabulary FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_vocab_admin" ON public.vocabulary FOR INSERT
  TO authenticated WITH CHECK (false);
CREATE POLICY "update_vocab_admin" ON public.vocabulary FOR UPDATE
  TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "delete_vocab_admin" ON public.vocabulary FOR DELETE
  TO authenticated USING (false);

-- Flashcards table
CREATE TABLE IF NOT EXISTS public.flashcards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vocabulary_id UUID REFERENCES public.vocabulary(id) ON DELETE CASCADE,
  fijian TEXT NOT NULL,
  english TEXT NOT NULL,
  example_sentence_fijian TEXT,
  example_sentence_english TEXT,
  audio_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_flashcards_all" ON public.flashcards FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_flashcards_admin" ON public.flashcards FOR INSERT
  TO authenticated WITH CHECK (false);
CREATE POLICY "update_flashcards_admin" ON public.flashcards FOR UPDATE
  TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "delete_flashcards_admin" ON public.flashcards FOR DELETE
  TO authenticated USING (false);

-- Reviews (spaced repetition) table
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  flashcard_id UUID REFERENCES public.flashcards(id) ON DELETE CASCADE,
  correct_count INTEGER DEFAULT 0,
  incorrect_count INTEGER DEFAULT 0,
  last_reviewed_at TIMESTAMPTZ DEFAULT NOW(),
  next_review_at TIMESTAMPTZ DEFAULT NOW(),
  ease_factor FLOAT DEFAULT 2.5,
  interval_days INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, flashcard_id)
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_reviews" ON public.reviews FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_reviews" ON public.reviews FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_reviews" ON public.reviews FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_reviews" ON public.reviews FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- User progress table
CREATE TABLE IF NOT EXISTS public.user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_activity_date DATE DEFAULT CURRENT_DATE,
  vocab_learned INTEGER DEFAULT 0,
  lessons_completed INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_progress" ON public.user_progress FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_progress" ON public.user_progress FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_progress" ON public.user_progress FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_progress" ON public.user_progress FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Completed lessons tracking
CREATE TABLE IF NOT EXISTS public.completed_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

ALTER TABLE public.completed_lessons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_completed" ON public.completed_lessons FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_completed" ON public.completed_lessons FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_completed" ON public.completed_lessons FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_completed" ON public.completed_lessons FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Achievements table
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  condition_type TEXT NOT NULL,
  condition_value INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_achievements_all" ON public.achievements FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_achievements_admin" ON public.achievements FOR INSERT
  TO authenticated WITH CHECK (false);
CREATE POLICY "update_achievements_admin" ON public.achievements FOR UPDATE
  TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "delete_achievements_admin" ON public.achievements FOR DELETE
  TO authenticated USING (false);

-- User achievements table
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES public.achievements(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_achievements" ON public.user_achievements FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_achievements" ON public.user_achievements FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_achievements" ON public.user_achievements FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_achievements" ON public.user_achievements FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Culture articles table
CREATE TABLE IF NOT EXISTS public.culture_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT,
  content TEXT NOT NULL,
  category TEXT,
  image_url TEXT,
  reading_time_minutes INTEGER DEFAULT 2,
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.culture_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_articles_all" ON public.culture_articles FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_articles_admin" ON public.culture_articles FOR INSERT
  TO authenticated WITH CHECK (false);
CREATE POLICY "update_articles_admin" ON public.culture_articles FOR UPDATE
  TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "delete_articles_admin" ON public.culture_articles FOR DELETE
  TO authenticated USING (false);

-- Chat sessions table
CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  messages JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_chat" ON public.chat_sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_chat" ON public.chat_sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_chat" ON public.chat_sessions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_chat" ON public.chat_sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
