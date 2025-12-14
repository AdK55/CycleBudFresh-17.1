import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea } from 'recharts';
import { CycleInfo } from '@/types/database';
import { getPhaseColor } from '@/lib/cycle-utils';

interface HormoneChartProps {
  cycleInfo: CycleInfo;
  cycleLength?: number;
}

export function HormoneChart({ cycleInfo, cycleLength = 28 }: HormoneChartProps) {
  const { currentDay } = cycleInfo;

  const data = useMemo(() => {
    return Array.from({ length: cycleLength }, (_, i) => {
      const day = i + 1;
      
      // Estrogen curve: low during menstrual, rises in follicular, peaks at ovulation, secondary rise in luteal
      let estrogen = 20;
      if (day <= 5) {
        estrogen = 15 + (day / 5) * 10;
      } else if (day <= 13) {
        estrogen = 25 + ((day - 5) / 8) * 70;
      } else if (day === 14) {
        estrogen = 95;
      } else if (day <= 16) {
        estrogen = 95 - ((day - 14) / 2) * 30;
      } else if (day <= 21) {
        estrogen = 65 + ((day - 16) / 5) * 20;
      } else {
        estrogen = 85 - ((day - 21) / 7) * 60;
      }

      // Progesterone curve: low until ovulation, rises in luteal, drops before period
      let progesterone = 10;
      if (day <= 14) {
        progesterone = 10;
      } else if (day <= 21) {
        progesterone = 10 + ((day - 14) / 7) * 80;
      } else {
        progesterone = 90 - ((day - 21) / 7) * 80;
      }

      return {
        day,
        estrogen: Math.max(0, Math.min(100, estrogen)),
        progesterone: Math.max(0, Math.min(100, progesterone)),
      };
    });
  }, [cycleLength]);

  const phases = [
    { x1: 1, x2: 5, color: getPhaseColor('menstrual') },
    { x1: 5, x2: 13, color: getPhaseColor('follicular') },
    { x1: 13, x2: 16, color: getPhaseColor('ovulation') },
    { x1: 16, x2: 28, color: getPhaseColor('luteal') },
  ];

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="estrogenGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(199, 89%, 48%)" stopOpacity={0.4}/>
              <stop offset="95%" stopColor="hsl(199, 89%, 48%)" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="progesteroneGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(280, 60%, 55%)" stopOpacity={0.4}/>
              <stop offset="95%" stopColor="hsl(280, 60%, 55%)" stopOpacity={0}/>
            </linearGradient>
          </defs>

          {/* Phase background areas */}
          {phases.map((phase, i) => (
            <ReferenceArea
              key={i}
              x1={phase.x1}
              x2={phase.x2}
              fill={phase.color}
              fillOpacity={0.1}
            />
          ))}

          <XAxis 
            dataKey="day" 
            tick={{ fontSize: 10, fill: 'hsl(215, 20%, 55%)' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            tick={{ fontSize: 10, fill: 'hsl(215, 20%, 55%)' }}
            tickLine={false}
            axisLine={false}
            domain={[0, 100]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(222, 47%, 14%)',
              border: '1px solid hsl(217, 33%, 25%)',
              borderRadius: '8px',
              fontSize: '12px',
            }}
            labelStyle={{ color: 'hsl(210, 40%, 98%)' }}
          />
          
          <Area
            type="monotone"
            dataKey="estrogen"
            stroke="hsl(199, 89%, 48%)"
            strokeWidth={2}
            fill="url(#estrogenGradient)"
            name="Estrogen"
          />
          <Area
            type="monotone"
            dataKey="progesterone"
            stroke="hsl(280, 60%, 55%)"
            strokeWidth={2}
            fill="url(#progesteroneGradient)"
            name="Progesterone"
          />

          {/* Current day marker */}
          <ReferenceLine
            x={currentDay}
            stroke="hsl(210, 40%, 98%)"
            strokeWidth={2}
            strokeDasharray="4 4"
          />
        </AreaChart>
      </ResponsiveContainer>

      <div className="flex justify-center gap-6 mt-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-primary" />
          <span className="text-xs text-muted-foreground">Estrogen</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-accent" />
          <span className="text-xs text-muted-foreground">Progesterone</span>
        </div>
      </div>
    </div>
  );
}
