import { DailyInsight } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dna, Brain, Zap, Cookie, Target } from 'lucide-react';

interface DayInsightCardProps {
  insight: DailyInsight;
}

export function DayInsightCard({ insight }: DayInsightCardProps) {
  const sections = [
    {
      icon: Dna,
      emoji: '🧬',
      title: insight.biology_title,
      content: insight.biology_content,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      icon: Brain,
      emoji: '💭',
      title: insight.emotional_title,
      content: insight.emotional_content,
      color: 'text-accent',
      bgColor: 'bg-accent/10',
    },
    {
      icon: Zap,
      emoji: '🎯',
      title: insight.energy_title,
      content: insight.energy_content,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-400/10',
    },
    {
      icon: Cookie,
      emoji: '🍫',
      title: insight.cravings_title,
      content: insight.cravings_content,
      color: 'text-orange-400',
      bgColor: 'bg-orange-400/10',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Mission Card - Highlighted */}
      <Card className="glass border-primary/30 glow">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <Target className="h-4 w-4 text-primary" />
            </div>
            <span className="text-primary">🎬 {insight.mission_title}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-foreground font-medium">{insight.mission_content}</p>
        </CardContent>
      </Card>

      {/* Other insight cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sections.map((section, index) => (
          <Card key={index} className="glass">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className={`w-7 h-7 rounded-lg ${section.bgColor} flex items-center justify-center`}>
                  <section.icon className={`h-3.5 w-3.5 ${section.color}`} />
                </div>
                <span className={section.color}>
                  {section.emoji} {section.title}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{section.content}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
