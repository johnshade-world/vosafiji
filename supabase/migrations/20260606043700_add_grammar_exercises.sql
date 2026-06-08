
CREATE TABLE IF NOT EXISTS public.grammar_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_number INTEGER NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  -- 'mcq' | 'fill_blank' | 'reorder'
  type TEXT NOT NULL CHECK (type IN ('mcq', 'fill_blank', 'reorder')),
  rule_title TEXT NOT NULL,
  rule_explanation TEXT NOT NULL,
  question TEXT NOT NULL,
  -- For mcq: array of option strings
  -- For fill_blank: ["before_blank", "after_blank"] parts
  -- For reorder: array of word tokens in shuffled order
  options JSONB,
  -- For mcq: index into options
  -- For fill_blank: the correct word/phrase
  -- For reorder: array of tokens in correct order
  answer JSONB NOT NULL,
  xp_reward INTEGER DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.grammar_exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_grammar_all" ON public.grammar_exercises FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "insert_grammar_admin" ON public.grammar_exercises FOR INSERT
  TO authenticated WITH CHECK (false);
CREATE POLICY "update_grammar_admin" ON public.grammar_exercises FOR UPDATE
  TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY "delete_grammar_admin" ON public.grammar_exercises FOR DELETE
  TO authenticated USING (false);

-- Track which grammar exercises a user has completed
CREATE TABLE IF NOT EXISTS public.completed_grammar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  exercise_id UUID REFERENCES public.grammar_exercises(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, exercise_id)
);

ALTER TABLE public.completed_grammar ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_grammar" ON public.completed_grammar FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_grammar" ON public.completed_grammar FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_grammar" ON public.completed_grammar FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_grammar" ON public.completed_grammar FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
