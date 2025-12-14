import { useMemo } from 'react';
import { CycleInfo, Phase } from '@/types/database';
import { getPhaseColor, getPhaseName, getPhaseEmoji } from '@/lib/cycle-utils';

interface CycleArcProps {
  cycleInfo: CycleInfo;
  cycleLength?: number;
}

export function CycleArc({ cycleInfo, cycleLength = 28 }: CycleArcProps) {
  const { currentDay, phase } = cycleInfo;

  const phases = useMemo(() => [
    { name: 'menstrual' as Phase, start: 1, end: 5, label: 'Menstrual' },
    { name: 'follicular' as Phase, start: 6, end: 13, label: 'Follicular' },
    { name: 'ovulation' as Phase, start: 14, end: 16, label: 'Ovulation' },
    { name: 'luteal' as Phase, start: 17, end: 28, label: 'Luteal' },
  ], []);

  const radius = 120;
  const strokeWidth = 20;
  const centerX = 150;
  const centerY = 150;

  const polarToCartesian = (angle: number, r: number) => {
    const radians = (angle - 90) * Math.PI / 180;
    return {
      x: centerX + r * Math.cos(radians),
      y: centerY + r * Math.sin(radians),
    };
  };

  const describeArc = (startAngle: number, endAngle: number) => {
    const start = polarToCartesian(endAngle, radius);
    const end = polarToCartesian(startAngle, radius);
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
  };

  const dayToAngle = (day: number) => (day / cycleLength) * 360;

  const currentAngle = dayToAngle(currentDay);
  const markerPos = polarToCartesian(currentAngle, radius);

  return (
    <div className="relative">
      <svg width="300" height="300" viewBox="0 0 300 300">
        {/* Phase arcs */}
        {phases.map((p) => (
          <path
            key={p.name}
            d={describeArc(dayToAngle(p.start), dayToAngle(p.end + 0.5))}
            fill="none"
            stroke={getPhaseColor(p.name)}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            opacity={phase === p.name ? 1 : 0.3}
            className="transition-opacity duration-300"
          />
        ))}

        {/* Current day marker */}
        <circle
          cx={markerPos.x}
          cy={markerPos.y}
          r={14}
          fill="hsl(var(--background))"
          stroke={getPhaseColor(phase)}
          strokeWidth={3}
        />
        <text
          x={markerPos.x}
          y={markerPos.y + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-foreground text-xs font-bold"
        >
          {currentDay}
        </text>

        {/* Center content */}
        <text
          x={centerX}
          y={centerY - 20}
          textAnchor="middle"
          className="fill-foreground text-4xl"
        >
          {getPhaseEmoji(phase)}
        </text>
        <text
          x={centerX}
          y={centerY + 15}
          textAnchor="middle"
          className="fill-foreground text-sm font-semibold"
        >
          {getPhaseName(phase)}
        </text>
        <text
          x={centerX}
          y={centerY + 35}
          textAnchor="middle"
          className="fill-muted-foreground text-xs"
        >
          Day {currentDay} of {cycleLength}
        </text>
      </svg>

      {/* Phase legend */}
      <div className="flex flex-wrap justify-center gap-3 mt-4">
        {phases.map((p) => (
          <div
            key={p.name}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs ${
              phase === p.name ? 'bg-secondary' : ''
            }`}
          >
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: getPhaseColor(p.name) }}
            />
            <span className={phase === p.name ? 'text-foreground font-medium' : 'text-muted-foreground'}>
              {p.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
