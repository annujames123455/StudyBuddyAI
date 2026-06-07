import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

const GlassCard: React.FC<GlassCardProps> = ({ 
  children, 
  className = '', 
  interactive = false, 
  onClick, 
  style 
}) => {
  const baseClasses = 'bg-glass-bg backdrop-blur-[14px] border border-glass-border rounded-md p-6 shadow-glass transition-all duration-300 relative overflow-hidden z-[1] hover:bg-glass-hover hover:border-white/10';
  const interactiveClasses = interactive ? 'hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(139,92,246,0.15)] hover:border-glass-focus' : '';
  
  return (
    <div 
      className={`${baseClasses} ${interactiveClasses} ${className}`}
      onClick={onClick}
      style={{ ...style, cursor: onClick ? 'pointer' : style?.cursor }}
    >
      {children}
    </div>
  );
};

export default GlassCard;
