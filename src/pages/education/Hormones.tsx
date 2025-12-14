import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const hormones = [
  { name: 'Estrogen', emoji: '💙', color: 'hsl(199, 89%, 48%)', description: 'The main female hormone. Think of it as the "feel good" hormone. When estrogen is high, she generally feels more energetic, confident, and social. It builds the uterine lining and affects everything from mood to skin.' },
  { name: 'Progesterone', emoji: '💜', color: 'hsl(280, 60%, 55%)', description: 'The "chill manager" hormone. It rises after ovulation and has a calming effect. When it drops before the period, that\'s often when PMS symptoms kick in. It\'s preparing the body for potential pregnancy.' },
  { name: 'FSH', emoji: '🔵', color: 'hsl(210, 70%, 50%)', description: 'Follicle-Stimulating Hormone. It tells the ovaries to start developing eggs. It\'s like the project manager that kicks off each cycle by getting the follicles ready for action.' },
  { name: 'LH', emoji: '⭐', color: 'hsl(45, 90%, 50%)', description: 'Luteinizing Hormone. It surges right before ovulation and triggers egg release. When you hear about ovulation tests, they\'re detecting this LH surge.' },
];

export default function Hormones() {
  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">🧪 Hormones Decoded</h1>
          <p className="text-muted-foreground">The chemical messengers running the show, explained simply</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {hormones.map((h) => (
            <Card key={h.name} className="glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="text-2xl">{h.emoji}</span>
                  <span style={{ color: h.color }}>{h.name}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{h.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
