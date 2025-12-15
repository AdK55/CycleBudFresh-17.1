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
      const normalizedDay = (day / cycleLength) * 28; // Normalize to 28-day reference
      
      // Estrogen curve based on NIH/medical literature:
      // - Low during menstruation (days 1-5, ~20-50 pg/mL)
      // - Rises during follicular phase (days 6-12, up to ~200-400 pg/mL)
      // - Peaks just before ovulation (day 12-13, ~200-400 pg/mL threshold for LH surge)
      // - Brief drop after ovulation
      // - Secondary rise in mid-luteal phase (day 19-23, ~100-200 pg/mL)
      // - Falls before menstruation
      let estrogen: number;
      if (normalizedDay <= 4) {
        // Menstrual phase - low estrogen
        estrogen = 15 + (normalizedDay / 4) * 10;
      } else if (normalizedDay <= 12) {
        // Follicular phase - gradual rise to pre-ovulatory peak
        const progress = (normalizedDay - 4) / 8;
        estrogen = 25 + Math.pow(progress, 1.5) * 70;
      } else if (normalizedDay <= 14) {
        // Pre-ovulatory peak (LH surge trigger at ~200pg/mL sustained 50hrs)
        estrogen = 95;
      } else if (normalizedDay <= 16) {
        // Post-ovulation dip
        const progress = (normalizedDay - 14) / 2;
        estrogen = 95 - progress * 35;
      } else if (normalizedDay <= 22) {
        // Secondary luteal rise (corpus luteum produces estrogen)
        const progress = (normalizedDay - 16) / 6;
        estrogen = 60 + Math.sin(progress * Math.PI / 2) * 20;
      } else {
        // Pre-menstrual decline
        const progress = (normalizedDay - 22) / 6;
        estrogen = 80 - Math.pow(progress, 0.7) * 60;
      }

      // Progesterone curve based on NIH/medical literature:
      // - Very low during follicular phase (days 1-14, <1 ng/mL)
      // - Rises rapidly after ovulation from corpus luteum
      // - Peaks mid-luteal phase (day 21, ~10-25 ng/mL)
      // - Falls sharply if no implantation
      let progesterone: number;
      if (normalizedDay <= 14) {
        // Follicular phase - minimal progesterone
        progesterone = 5 + Math.sin((normalizedDay / 14) * Math.PI * 0.1) * 3;
      } else if (normalizedDay <= 21) {
        // Luteal rise - corpus luteum secretion
        const progress = (normalizedDay - 14) / 7;
        progesterone = 8 + Math.pow(progress, 0.8) * 82;
      } else {
        // Pre-menstrual decline (corpus luteum regression)
        const progress = (normalizedDay - 21) / 7;
        progesterone = 90 - Math.pow(progress, 1.2) * 85;
      }

      return {
        day,
        estrogen: Math.round(Math.max(0, Math.min(100, estrogen))),
        progesterone: Math.round(Math.max(0, Math.min(100, progesterone))),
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
              <stop offset="5%" stopColor="hsl(10, 70%, 65%)" stopOpacity={0.5}/>
              <stop offset="95%" stopColor="hsl(10, 70%, 65%)" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="progesteroneGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(260, 50%, 70%)" stopOpacity={0.6}/>
              <stop offset="95%" stopColor="hsl(260, 50%, 70%)" stopOpacity={0}/>
            </linearGradient>
          </defs>

          <XAxis 
            dataKey="day" 
            tick={false}
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            tick={false}
            tickLine={false}
            axisLine={false}
            domain={[0, 100]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(222, 41%, 12%)',
              border: '1px solid hsl(217, 33%, 25%)',
              borderRadius: '12px',
              fontSize: '12px',
            }}
            labelStyle={{ color: 'hsl(210, 40%, 98%)' }}
          />
          
          <Area
            type="natural"
            dataKey="progesterone"
            stroke="hsl(260, 50%, 70%)"
            strokeWidth={2}
            fill="url(#progesteroneGradient)"
            name="Progesterone"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
          <Area
            type="natural"
            dataKey="estrogen"
            stroke="hsl(10, 70%, 65%)"
            strokeWidth={2}
            fill="url(#estrogenGradient)"
            name="Estrogen"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />

          {/* Current day marker */}
          <ReferenceLine
            x={currentDay}
            stroke="hsl(215, 20%, 40%)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        </AreaChart>
      </ResponsiveContainer>

      <div className="flex justify-center gap-6 mt-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'hsl(10, 70%, 65%)' }} />
          <span className="text-xs text-muted-foreground">Estrogen</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'hsl(260, 50%, 70%)' }} />
          <span className="text-xs text-muted-foreground">Progesterone</span>
        </div>
      </div>
    </div>
  );
}
