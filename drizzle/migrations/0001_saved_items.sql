CREATE TABLE public.saved_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('career', 'pathway')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 300),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind, title)
);
GRANT SELECT, INSERT, DELETE ON public.saved_items TO authenticated;
GRANT ALL ON public.saved_items TO service_role;
ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read their own saved items" ON public.saved_items
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Students add their own saved items" ON public.saved_items
  FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Students remove their own saved items" ON public.saved_items
  FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);