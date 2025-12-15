import { CycleInfo, Phase } from '@/types/database';
import { differenceInDays, addDays, format } from 'date-fns';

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
  const lutealPhaseLength = Math.min(14, Math.floor(cycleLength * 0.5)); // Luteal phase is relatively fixed, but cap at 50% of cycle
  const ovulationStart = Math.max(periodLength + 1, cycleLength - lutealPhaseLength - 2); // 2 days for ovulation window, ensure it's after period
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

export type SubscriptionTier = 'free' | 'premium_10' | 'premium_100';

export interface TierInfo {
  name: string;
  limit: number;
  price: number;
  description: string;
}

export const SUBSCRIPTION_TIERS: Record<SubscriptionTier, TierInfo> = {
  free: { name: 'Free', limit: 1, price: 0, description: '1 person' },
  premium_10: { name: 'Standard', limit: 10, price: 1, description: '2-10 people' },
  premium_100: { name: 'Plus', limit: 100, price: 5, description: 'Up to 100 people' },
};

export function getSubscriptionLimit(tier: string): number {
  if (tier === 'premium_100' || tier === 'premium_20') return 100;
  if (tier === 'premium_10' || tier === 'premium_3') return 10;
  return 1;
}

export function getNextTier(currentTier: string, currentCount: number): SubscriptionTier | null {
  if (currentTier === 'free' && currentCount >= 1) return 'premium_10';
  if ((currentTier === 'premium_10' || currentTier === 'premium_3') && currentCount >= 10) return 'premium_100';
  if ((currentTier === 'premium_100' || currentTier === 'premium_20') && currentCount >= 100) return null;
  return null;
}
