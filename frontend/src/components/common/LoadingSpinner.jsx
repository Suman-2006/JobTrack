import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({
  size = 'md',
  label = 'Loading...',
  fullScreen = false,
}) => {
  const sizeClass = {
    sm: 'h-4 w-4',
    md: 'h-7 w-7',
    lg: 'h-10 w-10',
  }[size];

  if (fullScreen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0B0F19]">
        <Loader2 className={`${sizeClass} animate-spin text-[#8B5CF6]`} />
        {label && <p className="text-sm text-[#9CA3AF]">{label}</p>}
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center justify-center gap-2.5 py-12"
      role="status"
      aria-live="polite"
    >
      <Loader2 className={`${sizeClass} animate-spin text-[#8B5CF6]`} />
      {label && <p className="text-sm text-[#9CA3AF]">{label}</p>}
    </div>
  );
};

export default LoadingSpinner;
