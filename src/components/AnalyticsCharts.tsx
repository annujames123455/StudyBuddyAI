'use client';

import React, { useState } from 'react';

interface AnalyticsChartsProps {
  stats: {
    subjectProgress: Array<{ subject: string; progress: number; color: string }>;
    weeklyStudyHistory: Array<{ day: string; minutes: number }>;
    averageQuizScore: number;
    quizzesTaken: number;
  };
}

const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ stats }) => {
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  // --- SVG Dimensions ---
  const barChartWidth = 500;
  const barChartHeight = 200;
  const barPadding = 12;

  // --- 1. Bar Chart Calculations (Weekly Study History) ---
  const maxMinutes = Math.max(...stats.weeklyStudyHistory.map(d => d.minutes), 60);
  const barCount = stats.weeklyStudyHistory.length;
  const colWidth = barChartWidth / barCount;
  const barWidth = colWidth - barPadding * 2;

  // --- 2. Line Chart Calculations (Quiz Performance Trend) ---
  const quizScores = [70, 85, 78, 92, 80, 88, 95];
  const lineWidth = 500;
  const lineHeight = 200;
  const points = quizScores.map((score, index) => {
    const x = (index / (quizScores.length - 1)) * (lineWidth - 60) + 30;
    const y = lineHeight - (score / 100) * (lineHeight - 40) - 20;
    return { x, y, score };
  });

  const polylinePath = points.map(p => `${p.x},${p.y}`).join(' ');

  const cardClasses = 'bg-glass-bg backdrop-blur-[14px] border border-glass-border rounded-md p-6 shadow-glass transition-all duration-300 relative overflow-hidden z-[1] hover:bg-glass-hover hover:border-white/10 flex-1 min-w-[320px]';

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Subject Wise Progress Grid */}
      <div className="flex gap-6 flex-wrap md:flex-row flex-col">
        
        {/* Weekly Study Time (Bar Chart) */}
        <div className={cardClasses}>
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold text-lg font-secondary">Weekly Learning Hours</h3>
            <span className="text-xs text-muted">Minutes studied per day</span>
          </div>
          
          <div className="relative h-[200px] w-full flex items-center justify-center mt-4">
            <svg 
              viewBox={`0 0 ${barChartWidth} ${barChartHeight}`} 
              width="100%" 
              height="100%"
              style={{ overflow: 'visible' }}
            >
              {/* Y Axis Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const y = barChartHeight - ratio * (barChartHeight - 30) - 20;
                return (
                  <g key={i}>
                    <line 
                      x1="0" 
                      y1={y} 
                      x2={barChartWidth} 
                      y2={y} 
                      stroke="var(--glass-border)" 
                      strokeDasharray="4 4"
                    />
                    <text 
                      x="-10" 
                      y={y + 4} 
                      fill="var(--text-muted)" 
                      fontSize="10" 
                      textAnchor="end"
                    >
                      {Math.round(ratio * maxMinutes)}m
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {stats.weeklyStudyHistory.map((d, index) => {
                const barHeight = (d.minutes / maxMinutes) * (barChartHeight - 30);
                const x = index * colWidth + barPadding;
                const y = barChartHeight - barHeight - 20;

                return (
                  <g 
                    key={index}
                    onMouseEnter={() => setHoveredBar(index)}
                    onMouseLeave={() => setHoveredBar(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <defs>
                      <linearGradient id={`barGrad-${index}`} x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="var(--primary)" />
                        <stop offset="100%" stopColor="var(--secondary)" />
                      </linearGradient>
                    </defs>
                    {/* Shadow highlight bar */}
                    <rect
                      x={x - 2}
                      y={0}
                      width={barWidth + 4}
                      height={barChartHeight - 20}
                      fill="rgba(255,255,255,0.01)"
                      rx="4"
                    />
                    {/* Actual Bar */}
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      fill={`url(#barGrad-${index})`}
                      rx="6"
                      style={{
                        transition: 'all 0.3s ease',
                        filter: hoveredBar === index ? 'drop-shadow(0 0 8px var(--primary-glow))' : 'none',
                        opacity: hoveredBar !== null && hoveredBar !== index ? 0.6 : 1
                      }}
                    />
                    {/* X Axis Label */}
                    <text
                      x={x + barWidth / 2}
                      y={barChartHeight}
                      fill="var(--text-muted)"
                      fontSize="11"
                      fontWeight="500"
                      textAnchor="middle"
                    >
                      {d.day}
                    </text>
                    {/* Hover tooltip value */}
                    {hoveredBar === index && (
                      <g>
                        <rect
                          x={x + barWidth / 2 - 25}
                          y={y - 28}
                          width="50"
                          height="20"
                          fill="rgba(0,0,0,0.85)"
                          rx="4"
                          stroke="var(--glass-border)"
                        />
                        <text
                          x={x + barWidth / 2}
                          y={y - 14}
                          fill="white"
                          fontSize="10"
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          {d.minutes}m
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Quiz Performance Trends (Line Chart) */}
        <div className={cardClasses}>
          <div className="flex flex-col gap-1">
            <h3 className="font-semibold text-lg font-secondary">Quiz Scores History</h3>
            <span className="text-xs text-muted">Performance over last 7 tests</span>
          </div>

          <div className="relative h-[200px] w-full flex items-center justify-center mt-4">
            <svg 
              viewBox={`0 0 ${lineWidth} ${lineHeight}`} 
              width="100%" 
              height="100%"
              style={{ overflow: 'visible' }}
            >
              {/* Y Axis Grid Lines */}
              {[0, 25, 50, 75, 100].map((score, i) => {
                const y = lineHeight - (score / 100) * (lineHeight - 40) - 20;
                return (
                  <g key={i}>
                    <line 
                      x1="30" 
                      y1={y} 
                      x2={lineWidth - 30} 
                      y2={y} 
                      stroke="var(--glass-border)" 
                      strokeDasharray="4 4"
                    />
                    <text 
                      x="20" 
                      y={y + 4} 
                      fill="var(--text-muted)" 
                      fontSize="10" 
                      textAnchor="end"
                    >
                      {score}%
                    </text>
                  </g>
                );
              })}

              <defs>
                <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--primary)" />
                  <stop offset="100%" stopColor="var(--accent)" />
                </linearGradient>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Connecting Trend Line */}
              <polyline
                fill="none"
                stroke="url(#lineGrad)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylinePath}
                filter="url(#glow)"
              />

              {/* Node Circles */}
              {points.map((p, i) => (
                <g key={i}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="8"
                    fill="var(--bg-main)"
                    stroke="var(--primary)"
                    strokeWidth="3"
                    style={{ transition: 'transform 0.2s', cursor: 'pointer' }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as any).setAttribute('transform', 'scale(1.3)');
                      (e.currentTarget as any).style.transformOrigin = `${p.x}px ${p.y}px`;
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as any).removeAttribute('transform');
                    }}
                  />
                  {/* Floating Quiz Score Value */}
                  <text
                    x={p.x}
                    y={p.y - 12}
                    fill="var(--text-main)"
                    fontSize="10"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {p.score}%
                  </text>
                  {/* Test number labels */}
                  <text
                    x={p.x}
                    y={lineHeight}
                    fill="var(--text-muted)"
                    fontSize="10"
                    textAnchor="middle"
                  >
                    T{i + 1}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

      </div>

      {/* Progress Bars Row */}
      <div className="bg-glass-bg backdrop-blur-[14px] border border-glass-border rounded-md p-6 shadow-glass transition-all duration-300 relative overflow-hidden z-[1] hover:bg-glass-hover hover:border-white/10 mt-6">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold text-lg font-secondary">Subject Mastery</h3>
          <span className="text-xs text-muted">Progress across core categories</span>
        </div>

        <div className="flex flex-col gap-4 mt-5">
          {stats.subjectProgress.map((subj, index) => (
            <div key={index} className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span style={{ fontWeight: 600 }}>{subj.subject}</span>
                <span style={{ color: subj.color, fontWeight: 'bold' }}>{subj.progress}% Mastery</span>
              </div>
              <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full transition-all duration-1000 ease-out" 
                  style={{ 
                    width: `${subj.progress}%`, 
                    backgroundColor: subj.color,
                    boxShadow: `0 0 10px ${subj.color}44`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsCharts;
