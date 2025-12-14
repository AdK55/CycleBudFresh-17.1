-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  subscription_tier TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'premium_3', 'premium_20')),
  stripe_customer_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create tracked_persons table
CREATE TABLE public.tracked_persons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  last_period_date DATE NOT NULL,
  cycle_length INTEGER NOT NULL DEFAULT 28,
  period_length INTEGER NOT NULL DEFAULT 5,
  birth_year INTEGER,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on tracked_persons
ALTER TABLE public.tracked_persons ENABLE ROW LEVEL SECURITY;

-- Tracked persons policies
CREATE POLICY "Users can view own tracked persons" ON public.tracked_persons FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tracked persons" ON public.tracked_persons FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tracked persons" ON public.tracked_persons FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own tracked persons" ON public.tracked_persons FOR DELETE USING (auth.uid() = user_id);

-- Create daily_insights table with 28 days of content
CREATE TABLE public.daily_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cycle_day INTEGER NOT NULL CHECK (cycle_day >= 1 AND cycle_day <= 28),
  phase TEXT NOT NULL CHECK (phase IN ('menstrual', 'follicular', 'ovulation', 'luteal')),
  biology_title TEXT NOT NULL,
  biology_content TEXT NOT NULL,
  emotional_title TEXT NOT NULL,
  emotional_content TEXT NOT NULL,
  energy_title TEXT NOT NULL,
  energy_content TEXT NOT NULL,
  cravings_title TEXT NOT NULL,
  cravings_content TEXT NOT NULL,
  mission_title TEXT NOT NULL,
  mission_content TEXT NOT NULL,
  UNIQUE(cycle_day)
);

-- Daily insights is public read-only
ALTER TABLE public.daily_insights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read daily insights" ON public.daily_insights FOR SELECT USING (true);

-- Create phase_content table for educational content
CREATE TABLE public.phase_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phase TEXT NOT NULL UNIQUE CHECK (phase IN ('menstrual', 'follicular', 'ovulation', 'luteal')),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  description TEXT NOT NULL,
  duration_days TEXT NOT NULL,
  hormone_summary TEXT NOT NULL,
  physical_symptoms TEXT[] NOT NULL,
  emotional_patterns TEXT[] NOT NULL,
  do_this TEXT[] NOT NULL,
  avoid_this TEXT[] NOT NULL,
  color TEXT NOT NULL
);

-- Phase content is public read-only
ALTER TABLE public.phase_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read phase content" ON public.phase_content FOR SELECT USING (true);

-- Create life_stages_content table
CREATE TABLE public.life_stages_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  stage TEXT NOT NULL UNIQUE CHECK (stage IN ('teens', 'twenties_thirties', 'forties_plus', 'menopause')),
  title TEXT NOT NULL,
  age_range TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  description TEXT NOT NULL,
  cycle_characteristics TEXT[] NOT NULL,
  common_experiences TEXT[] NOT NULL,
  support_tips TEXT[] NOT NULL
);

-- Life stages content is public read-only
ALTER TABLE public.life_stages_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read life stages content" ON public.life_stages_content FOR SELECT USING (true);

-- Create faq_content table
CREATE TABLE public.faq_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- FAQ content is public read-only
ALTER TABLE public.faq_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read faq content" ON public.faq_content FOR SELECT USING (true);

-- Create function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tracked_persons_updated_at
  BEFORE UPDATE ON public.tracked_persons
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();