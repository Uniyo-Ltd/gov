import { FC } from 'react';

interface LoadingSpinnerProps {
  className?: string;
}

const LoadingSpinner: FC<LoadingSpinnerProps> = ({ className = '' }) => {
  return (
    <div className={`flex justify-center items-center p-8 ${className}`}>
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 rounded-full border-4 border-t-neon-blue border-r-neon-purple border-b-neon-pink border-l-neon-green animate-spin"></div>
        <div className="absolute inset-0 rounded-full border-4 border-transparent animate-pulse shadow-[0_0_15px_rgba(0,240,255,0.5)]"></div>
      </div>
    </div>
  );
};

export default LoadingSpinner; 