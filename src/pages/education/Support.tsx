import { AppLayout } from '@/components/layout/AppLayout';
import { usePhaseContent } from '@/hooks/useEducationalContent';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Check, X } from 'lucide-react';

export default function Support() {
  const { phases, loading } = usePhaseContent();

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">💪 The Support Playbook</h1>
          <p className="text-muted-foreground">Phase-by-phase guide: what to do and what to avoid</p>
        </div>

        {loading ? (
          <div className="space-y-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-48" />)}</div>
        ) : (
          <div className="space-y-6">
            {phases.map((phase) => (
              <Card key={phase.phase} className="glass overflow-hidden">
                <div className="h-2" style={{ backgroundColor: phase.color }} />
                <CardHeader>
                  <CardTitle style={{ color: phase.color }}>{phase.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">{phase.subtitle}</p>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                      <h4 className="font-medium mb-3 flex items-center gap-2 text-green-400">
                        <Check className="h-4 w-4" /> Do This
                      </h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        {phase.do_this.map((item, i) => <li key={i}>• {item}</li>)}
                      </ul>
                    </div>
                    <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                      <h4 className="font-medium mb-3 flex items-center gap-2 text-red-400">
                        <X className="h-4 w-4" /> Avoid This
                      </h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        {phase.avoid_this.map((item, i) => <li key={i}>• {item}</li>)}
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
