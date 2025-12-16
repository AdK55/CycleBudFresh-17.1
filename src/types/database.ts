export interface Profile {
  id: string;
  user_id: string;
  email: string | null;
  subscription_tier: 'free' | 'premium_10' | 'premium_100' | 'forever';
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: 'active' | 'canceled' | 'past_due' | 'unpaid' | 'trialing' | 'incomplete' | 'incomplete_expired' | 'paused' | null;
  subscription_current_period_end: string | null;
  subscription_cancel_at_period_end: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface TrackedPerson {
  id: string;
  user_id: string;
  name: string;
  last_period_date: string;
  cycle_length: number;
  period_length: number;
  birth_year: number | null;
  notes: string | null;
  last_cycle_notification_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  tracked_person_id: string;
  type: 'new_cycle' | 'period_started' | 'period_ending_soon';
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface DailyInsight {
  id: string;
  cycle_day: number;
  phase: 'menstrual' | 'follicular' | 'ovulation' | 'luteal';
  biology_title: string;
  biology_content: string;
  emotional_title: string;
  emotional_content: string;
  energy_title: string;
  energy_content: string;
  cravings_title: string;
  cravings_content: string;
  mission_title: string;
  mission_content: string;
}

export interface PhaseContent {
  id: string;
  phase: 'menstrual' | 'follicular' | 'ovulation' | 'luteal';
  title: string;
  subtitle: string;
  description: string;
  duration_days: string;
  hormone_summary: string;
  physical_symptoms: string[];
  emotional_patterns: string[];
  do_this: string[];
  avoid_this: string[];
  color: string;
}

export interface LifeStageContent {
  id: string;
  stage: 'teens' | 'twenties_thirties' | 'forties_plus' | 'menopause';
  title: string;
  age_range: string;
  subtitle: string;
  description: string;
  cycle_characteristics: string[];
  common_experiences: string[];
  support_tips: string[];
}

export interface FaqContent {
  id: string;
  question: string;
  answer: string;
  category: string;
  sort_order: number;
}

export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export interface CycleInfo {
  currentDay: number;
  phase: Phase;
  daysUntilNextPeriod: number;
  daysIntoPeriod: number | null;
  nextPeriodDate: Date;
}
