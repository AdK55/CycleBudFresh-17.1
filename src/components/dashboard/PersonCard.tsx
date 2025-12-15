import { TrackedPerson, CycleInfo } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { calculateCycleInfo, getPhaseColor, getPhaseName, getPhaseEmoji, formatDate } from '@/lib/cycle-utils';
import { ChevronRight, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface PersonCardProps {
  person: TrackedPerson;
  locked?: boolean;
}

export function PersonCard({ person, locked = false }: PersonCardProps) {
  const navigate = useNavigate();
  const cycleInfo = calculateCycleInfo(person.last_period_date, person.cycle_length, person.period_length);
  const phaseColor = getPhaseColor(cycleInfo.phase);

  return (
    <Card 
      className={`glass transition-all group relative ${locked ? 'cursor-not-allowed opacity-30' : 'cursor-pointer hover:border-primary/50'}`}
      onClick={() => !locked && navigate(`/person/${person.id}`)}
    >
      {locked && (
        <div className="absolute inset-0 bg-black/80 rounded-lg z-10 flex items-center justify-center pointer-events-none">
          <div className="text-center p-4">
            <p className="text-white font-semibold mb-2">🔒 Locked</p>
            <p className="text-white/80 text-sm">Upgrade to view details</p>
          </div>
        </div>
      )}
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <span>{person.name}</span>
            <span className="text-2xl">{getPhaseEmoji(cycleInfo.phase)}</span>
          </CardTitle>
          <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Phase indicator */}
        <div 
          className="px-3 py-2 rounded-lg text-center"
          style={{ backgroundColor: `${phaseColor}20` }}
        >
          <p className="text-sm font-medium" style={{ color: phaseColor }}>
            {getPhaseName(cycleInfo.phase)} Phase
          </p>
          <p className="text-xs text-muted-foreground">
            Day {cycleInfo.currentDay} of {person.cycle_length}
          </p>
        </div>

        {/* Quick stats */}
        <div className="flex justify-between text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Next period in <span className="text-primary font-semibold">{cycleInfo.daysUntilNextPeriod}</span> days</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div 
            className="h-full rounded-full transition-all"
            style={{ 
              width: `${(cycleInfo.currentDay / person.cycle_length) * 100}%`,
              backgroundColor: phaseColor 
            }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
