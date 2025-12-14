import { AppLayout } from '@/components/layout/AppLayout';
import { useLifeStages } from '@/hooks/useEducationalContent';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function LifeStages() {
  const { stages, loading } = useLifeStages();

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">📅 Life Stages</h1>
          <p className="text-muted-foreground">How cycles evolve through different life phases</p>
        </div>

        {loading ? (
          <div className="space-y-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-48" />)}</div>
        ) : (
          <div className="space-y-6">
            {stages.map((stage) => (
              <Card key={stage.stage} className="glass">
                <CardHeader>
                  <CardTitle>{stage.title}</CardTitle>
                  <p className="text-sm text-primary">{stage.age_range} — {stage.subtitle}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p>{stage.description}</p>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="p-3 rounded-lg bg-secondary/50">
                      <h4 className="font-medium mb-2">Cycle Characteristics</h4>
                      <ul className="text-sm space-y-1 text-muted-foreground">
                        {stage.cycle_characteristics.map((c, i) => <li key={i}>• {c}</li>)}
                      </ul>
                    </div>
                    <div className="p-3 rounded-lg bg-primary/10">
                      <h4 className="font-medium mb-2 text-primary">How to Support</h4>
                      <ul className="text-sm space-y-1 text-muted-foreground">
                        {stage.support_tips.map((t, i) => <li key={i}>• {t}</li>)}
                      </ul>
                    </div>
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
