'use client';


export default function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center">
      <div className="w-12 h-12 border-4 border-t-neon-blue border-r-neon-purple border-b-neon-pink border-l-neon-green rounded-full animate-spin"></div>
      <div className="mt-3 text-sm text-white/70">Loading visualization...</div>
    </div>
  );
} 