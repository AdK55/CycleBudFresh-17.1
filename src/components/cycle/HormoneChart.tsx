import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea } from 'recharts';
import { CycleInfo } from '@/types/database';
import { getPhaseColor } from '@/lib/cycle-utils';

interface HormoneChartProps {
  cycleInfo: CycleInfo;
  cycleLength?: number;
  periodLength?: number;
}

export function HormoneChart({ cycleInfo, cycleLength = 28, periodLength = 5 }: HormoneChartProps) {
  const { currentDay, phase } = cycleInfo;
  
  // Custom label component for the day flag
  const DayFlagLabel = (props: any) => {
    const { viewBox } = props;
    if (!viewBox) return null;
    
    const phaseColor = getPhaseColor(phase);
    const x = viewBox.x || 0;
    const y = (viewBox.y || 0) - 10;
    
    // Estimate text width for the day number
    const textWidth = String(currentDay).length * 7;
    const boxWidth = Math.max(textWidth + 12, 28);
    const boxHeight = 20;
    const boxX = x - boxWidth / 2;
    const boxY = y - boxHeight;
    
    return (
      <g>
        {/* Background box */}
        <rect
          x={boxX}
          y={boxY}
          width={boxWidth}
          height={boxHeight}
          fill={phaseColor}
          rx={4}
          ry={4}
        />
        {/* Day number text */}
        <text
          x={x}
          y={y - 4}
          textAnchor="middle"
          fill="#fff"
          fontSize={12}
          fontWeight={600}
        >
          {currentDay}
        </text>
      </g>
    );
  };

  const data = useMemo(() => {
    // Calculate phase boundaries (same as phase bars calculation)
    const lutealPhaseLength = Math.min(14, Math.floor(cycleLength * 0.5)); // Cap at 50% of cycle
    const ovulationStart = Math.max(periodLength + 1, cycleLength - lutealPhaseLength - 2); // Ensure after period
    const ovulationEnd = Math.max(ovulationStart, cycleLength - lutealPhaseLength);
    const menstrualEnd = periodLength;
    const follicularStart = menstrualEnd + 1;
    const follicularEnd = Math.max(follicularStart, ovulationStart - 1);
    const lutealStart = ovulationEnd + 1;
    const lutealEnd = cycleLength;
    const lutealMid = Math.floor((lutealStart + lutealEnd) / 2);
    
    // Normalize to 28-day reference for hormone curve shape (hormone patterns are based on 28-day cycles)
    const normalizeDay = (day: number) => (day / cycleLength) * 28;
    
    return Array.from({ length: cycleLength }, (_, i) => {
      const day = i + 1;
      const normalizedDay = normalizeDay(day);
      
      // Estrogen curve based on NIH/medical literature:
      // - Low during menstruation (~20-50 pg/mL)
      // - Rises during follicular phase, up to ~200-400 pg/mL
      // - Peaks just before ovulation (~200-400 pg/mL threshold for LH surge)
      // - Brief drop after ovulation
      // - Secondary rise in mid-luteal phase (~100-200 pg/mL)
      // - Falls before menstruation
      let estrogen: number;
      if (day <= menstrualEnd) {
        // Menstrual phase - low estrogen
        const progress = day / menstrualEnd;
        estrogen = 15 + progress * 10;
      } else if (day <= follicularEnd) {
        // Follicular phase - gradual rise to pre-ovulatory peak
        // Use normalized day for curve shape, but base on actual phase boundaries
        const normalizedFollicularStart = normalizeDay(follicularStart);
        const normalizedFollicularEnd = normalizeDay(follicularEnd);
        const progress = (normalizedDay - normalizedFollicularStart) / (normalizedFollicularEnd - normalizedFollicularStart);
        estrogen = 25 + Math.pow(progress, 1.5) * 70;
      } else if (day <= ovulationEnd) {
        // Pre-ovulatory peak (LH surge trigger at ~200pg/mL sustained 50hrs)
        estrogen = 95;
      } else if (day <= lutealMid) {
        // Post-ovulation dip and secondary luteal rise
        const normalizedOvulationEnd = normalizeDay(ovulationEnd);
        const normalizedLutealMid = normalizeDay(lutealMid);
        const progress = (normalizedDay - normalizedOvulationEnd) / (normalizedLutealMid - normalizedOvulationEnd);
        if (normalizedDay <= 16) {
          // Post-ovulation dip
          estrogen = 95 - ((normalizedDay - normalizedOvulationEnd) / (16 - normalizedOvulationEnd)) * 35;
        } else {
          // Secondary luteal rise (corpus luteum produces estrogen)
          estrogen = 60 + Math.sin((normalizedDay - 16) / (normalizedLutealMid - 16) * Math.PI / 2) * 20;
        }
      } else {
        // Pre-menstrual decline
        const normalizedLutealMid = normalizeDay(lutealMid);
        const normalizedCycleEnd = 28;
        const progress = (normalizedDay - normalizedLutealMid) / (normalizedCycleEnd - normalizedLutealMid);
        estrogen = 80 - Math.pow(progress, 0.7) * 60;
      }

      // Progesterone curve based on NIH/medical literature:
      // - Very low during follicular phase (<1 ng/mL)
      // - Rises rapidly after ovulation from corpus luteum
      // - Peaks mid-luteal phase (~10-25 ng/mL)
      // - Falls sharply if no implantation
      let progesterone: number;
      const normalizedOvulationEnd = normalizeDay(ovulationEnd);
      const normalizedLutealMid = normalizeDay(lutealMid);
      const normalizedCycleEnd = 28;
      
      if (normalizedDay <= normalizedOvulationEnd) {
        // Follicular phase - minimal progesterone
        progesterone = 5 + Math.sin((normalizedDay / normalizedOvulationEnd) * Math.PI * 0.1) * 3;
      } else if (normalizedDay <= normalizedLutealMid) {
        // Luteal rise - corpus luteum secretion
        const progress = (normalizedDay - normalizedOvulationEnd) / (normalizedLutealMid - normalizedOvulationEnd);
        progesterone = 8 + Math.pow(progress, 0.8) * 82;
      } else {
        // Pre-menstrual decline (corpus luteum regression)
        const progress = (normalizedDay - normalizedLutealMid) / (normalizedCycleEnd - normalizedLutealMid);
        progesterone = 90 - Math.pow(progress, 1.2) * 85;
      }

      return {
        day,
        estrogen: Math.round(Math.max(0, Math.min(100, estrogen))),
        progesterone: Math.round(Math.max(0, Math.min(100, progesterone))),
      };
    });
  }, [cycleLength, periodLength]);

  // Phase ranges - dynamically calculated based on cycleLength and periodLength
  const phases = useMemo(() => {
    // Calculate phase boundaries dynamically based on cycle length
    // Luteal phase is typically 12-16 days (average 14 days) - relatively fixed
    const lutealPhaseLength = Math.min(14, Math.floor(cycleLength * 0.5)); // Cap at 50% of cycle
    const ovulationStart = Math.max(periodLength + 1, cycleLength - lutealPhaseLength - 2); // Ensure after period
    const ovulationEnd = Math.max(ovulationStart, cycleLength - lutealPhaseLength);
    const menstrualEnd = periodLength;
    const follicularStart = menstrualEnd + 1;
    const follicularEnd = Math.max(follicularStart, ovulationStart - 1);
    const lutealStart = ovulationEnd + 1;
    const lutealEnd = cycleLength;
    
    return [
      { x1: 1, x2: menstrualEnd, color: getPhaseColor('menstrual'), label: 'Menstrual' },
      { x1: follicularStart, x2: follicularEnd, color: getPhaseColor('follicular'), label: 'Follicular' },
      { x1: ovulationStart, x2: ovulationEnd, color: getPhaseColor('ovulation'), label: 'Ovulation' },
      { x1: lutealStart, x2: lutealEnd, color: getPhaseColor('luteal'), label: 'Luteal' },
    ];
  }, [periodLength, cycleLength]);

  return (
    <div className="w-full h-64 relative">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 30, right: 10, left: -20, bottom: 70 }}>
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
            label={<DayFlagLabel />}
          />
        </AreaChart>
      </ResponsiveContainer>

      {/* Phase bars on X-axis - rounded rectangles matching Cycle Overview style */}
      <div 
        className="absolute" 
        style={{ 
          bottom: '30px', // Position above labels, accounting for chart bottom margin
          left: '20px', // Match chart left margin
          right: '10px', // Match chart right margin
          height: '30px', // Thinner bar
          pointerEvents: 'none'
        }}
      >
        <svg 
          className="w-full h-full" 
          viewBox="0 0 100 30"
          preserveAspectRatio="none"
        >
          {phases.map((phase, index) => {
            const isCurrentPhase = 
              (cycleInfo.phase === 'menstrual' && phase.label === 'Menstrual') ||
              (cycleInfo.phase === 'follicular' && phase.label === 'Follicular') ||
              (cycleInfo.phase === 'ovulation' && phase.label === 'Ovulation') ||
              (cycleInfo.phase === 'luteal' && phase.label === 'Luteal');
            
            const startPercent = ((phase.x1 - 1) / cycleLength) * 100;
            const widthPercent = ((phase.x2 - phase.x1 + 1) / cycleLength) * 100;
            const height = 30; // Thinner bar
            const radius = height / 2; // Rounded ends for smooth transitions
            
            return (
              <rect
                key={index}
                x={startPercent}
                y="0"
                width={widthPercent}
                height={height}
                rx={radius}
                ry={radius}
                fill={phase.color}
                fillOpacity={isCurrentPhase ? 1 : 0.3}
                className="transition-opacity duration-300"
              />
            );
          })}
        </svg>
      </div>

      {/* Phase labels below the chart - aligned under each segment */}
      <div 
        className="absolute" 
        style={{ 
          bottom: '5px', // Position at bottom
          left: '20px', // Match chart left margin
          right: '10px', // Match chart right margin
          height: '20px',
        }}
      >
        {phases.map((phase, index) => {
          const isCurrentPhase = 
            (cycleInfo.phase === 'menstrual' && phase.label === 'Menstrual') ||
            (cycleInfo.phase === 'follicular' && phase.label === 'Follicular') ||
            (cycleInfo.phase === 'ovulation' && phase.label === 'Ovulation') ||
            (cycleInfo.phase === 'luteal' && phase.label === 'Luteal');
          
          const startPercent = ((phase.x1 - 1) / cycleLength) * 100;
          const widthPercent = ((phase.x2 - phase.x1 + 1) / cycleLength) * 100;
          return (
            <div
              key={index}
              className={`text-xs text-center absolute transition-opacity duration-300 ${
                isCurrentPhase ? 'opacity-100' : 'opacity-60'
              }`}
              style={{
                left: `${startPercent}%`,
                width: `${widthPercent}%`,
                color: phase.color,
                top: '50%',
                transform: 'translateY(-50%)',
              }}
            >
              {phase.label}
            </div>
          );
        })}
      </div>
    </div>
  );
}
