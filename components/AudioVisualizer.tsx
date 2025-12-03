import React from 'react';
import { AudioVisualizerProps } from '../types';

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ isActive, barColor = 'bg-orange-500' }) => {
  return (
    <div className="flex items-center justify-center space-x-1 h-12">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={`w-2 rounded-full transition-all duration-150 ease-in-out ${barColor} ${
            isActive ? 'animate-pulse' : 'h-2 opacity-50'
          }`}
          style={{
            height: isActive ? `${Math.random() * 24 + 8}px` : '4px',
            animationDuration: `${Math.random() * 0.5 + 0.3}s`
          }}
        />
      ))}
    </div>
  );
};

export default AudioVisualizer;
