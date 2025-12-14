import { useParams, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useTrackedPersons } from '@/hooks/useTrackedPersons';
import { useDailyInsights } from '@/hooks/useEducationalContent';
import { AppLayout } from '@/components/layout/AppLayout';
import { CycleArc } from '@/components/cycle/CycleArc';
import { HormoneChart } from '@/components/cycle/HormoneChart';
import { DayInsightCard } from '@/components/cycle/DayInsightCard';
import { calculateCycleInfo, formatDate } from '@/lib/cycle-utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function PersonDetail() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { persons, loading: personsLoading } = useTrackedPersons();
  const { getInsightForDay, loading: insightsLoading } = useDailyInsights();

  if (authLoading) return <div className="min-h-screen bg-background" />;
  if (!user) return <Navigate to="/auth" replace />;

  const person = persons.find(p => p.id === id);
  
  if (personsLoading) {
    return (
      <AppLayout>
        <div className="p-6 max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-80" />
        </div>
      </AppLayout>
    );
  }

  if (!person) {
    return <Navigate to="/dashboard" replace />;
  }

  const cycleInfo = calculateCycleInfo(person.last_period_date, person.cycle_length, person.period_length);
  const todayInsight = getInsightForDay(cycleInfo.currentDay);

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">{person.name}</h1>
          <p className="text-muted-foreground">Next period: {formatDate(cycleInfo.nextPeriodDate)}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="glass">
            <CardHeader><CardTitle>Cycle Overview</CardTitle></CardHeader>
            <CardContent className="flex justify-center">
              <CycleArc cycleInfo={cycleInfo} cycleLength={person.cycle_length} />
            </CardContent>
          </Card>

          <Card className="glass">
            <CardHeader><CardTitle>Hormone Levels</CardTitle></CardHeader>
            <CardContent>
              <HormoneChart cycleInfo={cycleInfo} cycleLength={person.cycle_length} />
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Day {cycleInfo.currentDay} Insights</h2>
          {insightsLoading ? (
            <Skeleton className="h-40" />
          ) : todayInsight ? (
            <DayInsightCard insight={todayInsight} />
          ) : (
            <p className="text-muted-foreground">No insights available for this day.</p>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
