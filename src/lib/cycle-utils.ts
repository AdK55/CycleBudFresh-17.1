import { CycleInfo, Phase } from '@/types/database';
import { differenceInDays, addDays, format } from 'date-fns';

// Cycle calculation constants
const DEFAULT_LUTEAL_PHASE_LENGTH = 14; // Average luteal phase length in days
const LUTEAL_PHASE_MAX_RATIO = 0.5; // Maximum ratio of cycle length for luteal phase
const OVULATION_WINDOW_DAYS = 2; // Ovulation window duration in days

/**
 * Calculates cycle information based on last period date, cycle length, and period length
 * @param lastPeriodDate - The date of the last period (ISO string or Date)
 * @param cycleLength - Average cycle length in days (default: 28)
 * @param periodLength - Average period length in days (default: 5)
 * @returns CycleInfo object with current day, phase, and related calculations
 */
export function calculateCycleInfo(lastPeriodDate: string, cycleLength: number = 28, periodLength: number = 5): CycleInfo {
  const lastPeriod = new Date(lastPeriodDate);
  const today = new Date();
  
  // Calculate days since last period
  const daysSinceLastPeriod = differenceInDays(today, lastPeriod);
  
  // Current day in cycle (1-indexed)
  const currentDay = (daysSinceLastPeriod % cycleLength) + 1;
  
  // Determine phase dynamically based on cycle length
  // Medical standard: Luteal phase is typically 12-16 days (average 14 days)
  // Ovulation typically occurs around day 14 in a 28-day cycle
  // For variable cycle lengths, we adjust proportionally
  const lutealPhaseLength = Math.min(DEFAULT_LUTEAL_PHASE_LENGTH, Math.floor(cycleLength * LUTEAL_PHASE_MAX_RATIO));
  const ovulationStart = Math.max(periodLength + 1, cycleLength - lutealPhaseLength - OVULATION_WINDOW_DAYS);
  const ovulationEnd = Math.max(ovulationStart, cycleLength - lutealPhaseLength);
  const follicularStart = periodLength + 1;
  const follicularEnd = Math.max(follicularStart, ovulationStart - 1);
  
  let phase: Phase;
  if (currentDay <= periodLength) {
    phase = 'menstrual';
  } else if (currentDay <= follicularEnd) {
    phase = 'follicular';
  } else if (currentDay <= ovulationEnd) {
    phase = 'ovulation';
  } else {
    phase = 'luteal';
  }
  
  // Days until next period
  const daysUntilNextPeriod = cycleLength - currentDay + 1;
  
  // Days into period (if currently menstruating)
  const daysIntoPeriod = phase === 'menstrual' ? currentDay : null;
  
  // Next period date
  const cycleNumber = Math.floor(daysSinceLastPeriod / cycleLength);
  const nextPeriodDate = addDays(lastPeriod, (cycleNumber + 1) * cycleLength);
  
  return {
    currentDay,
    phase,
    daysUntilNextPeriod,
    daysIntoPeriod,
    nextPeriodDate,
  };
}

export function getPhaseColor(phase: Phase): string {
  switch (phase) {
    case 'menstrual':
      return 'hsl(0, 70%, 50%)';
    case 'follicular':
      return 'hsl(150, 70%, 45%)';
    case 'ovulation':
      return 'hsl(45, 90%, 50%)';
    case 'luteal':
      return 'hsl(270, 60%, 55%)';
  }
}

export function getPhaseEmoji(phase: Phase): string {
  switch (phase) {
    case 'menstrual':
      return '🔴';
    case 'follicular':
      return '🌱';
    case 'ovulation':
      return '✨';
    case 'luteal':
      return '🌙';
  }
}

export function getPhaseName(phase: Phase): string {
  switch (phase) {
    case 'menstrual':
      return 'Menstrual';
    case 'follicular':
      return 'Follicular';
    case 'ovulation':
      return 'Ovulation';
    case 'luteal':
      return 'Luteal';
  }
}

export function getPhaseDescription(phase: Phase): string {
  switch (phase) {
    case 'menstrual':
      return 'The Reset Phase';
    case 'follicular':
      return 'The Rise Phase';
    case 'ovulation':
      return 'The Peak Phase';
    case 'luteal':
      return 'The Wind-Down Phase';
  }
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'MMM d, yyyy');
}

export type SubscriptionTier = 'free' | 'premium_10' | 'premium_100' | 'forever';

export interface TierInfo {
  name: string;
  limit: number;
  price: number;
  description: string;
  isOneTime?: boolean; // true for one-time payments, false/undefined for recurring
}

export const SUBSCRIPTION_TIERS: Record<SubscriptionTier, TierInfo> = {
  free: { name: 'Free', limit: 1, price: 0, description: '1 person' },
  premium_10: { name: 'Standard', limit: 10, price: 1, description: 'Up to 10 people' },
  premium_100: { name: 'Plus', limit: 30, price: 5, description: 'Up to 30 people' },
  forever: { name: 'Forever', limit: 10, price: 69, description: 'Up to 10 people', isOneTime: true },
};

export function getSubscriptionLimit(tier: string): number {
  if (tier === 'forever') return 10;
  if (tier === 'premium_100' || tier === 'premium_20') return 30;
  if (tier === 'premium_10' || tier === 'premium_3') return 10;
  return 1;
}

export function getNextTier(currentTier: string, currentCount: number): SubscriptionTier | null {
  if (currentTier === 'free' && currentCount >= 1) return 'premium_10';
  if ((currentTier === 'premium_10' || currentTier === 'premium_3') && currentCount >= 10) return 'premium_100';
  if ((currentTier === 'premium_100' || currentTier === 'premium_20') && currentCount >= 30) return null;
  // Forever can be suggested at any time
  return null;
}
