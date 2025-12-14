import { AppLayout } from '@/components/layout/AppLayout';
import { usePhaseContent } from '@/hooks/useEducationalContent';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function Cycle101() {
  const { phases, loading } = usePhaseContent();

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">📚 The Cycle 101</h1>
          <p className="text-muted-foreground">Everything you need to know about the menstrual cycle, explained like you're a buddy</p>
        </div>

        {loading ? (
          <div className="space-y-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-60" />)}</div>
        ) : (
          <div className="space-y-6">
            {phases.map((phase) => (
              <Card key={phase.phase} className="glass overflow-hidden">
                <div className="h-2" style={{ backgroundColor: phase.color }} />
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span style={{ color: phase.color }}>{phase.title}</span>
                    <span className="text-sm font-normal text-muted-foreground">({phase.duration_days} days)</span>
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">{phase.subtitle}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p>{phase.description}</p>
                  <div className="p-3 rounded-lg bg-secondary/50">
                    <p className="text-sm"><strong>Hormones:</strong> {phase.hormone_summary}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
