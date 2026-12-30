import { BriefcaseBusiness } from 'lucide-react';

const BrandLogo = ({ collapsed = false, size = 'md' }) => {
  const iconBox =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} flex shrink-0 items-center justify-center bg-[#8B5CF6] text-white shadow-sm shadow-[#8B5CF6]/30`}
      >
        <BriefcaseBusiness className={iconSize} strokeWidth={2.2} />
      </div>
      {!collapsed && (
        <span className={`${textSize} font-bold tracking-tight text-[#F9FAFB]`}>
          Job<span className="text-[#8B5CF6]">Track</span>
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
