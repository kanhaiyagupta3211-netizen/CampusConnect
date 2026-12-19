import { Layers } from 'lucide-react';

export default function Logo({ variant = 'light', size = 'md' }) {
  const isDarkBg = variant === 'dark';
  const iconBox =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} flex items-center justify-center bg-gradient-to-br from-electric-500 to-navy-800 shadow-sm ring-1 ring-white/15`}
      >
        <Layers className={`${iconSize} text-white`} />
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`${textSize} font-bold tracking-tight ${
            isDarkBg ? 'text-white' : 'text-navy-900'
          }`}
        >
          Campus<span className="text-electric-500">Connect</span>
        </span>
      </div>
    </div>
  );
}
