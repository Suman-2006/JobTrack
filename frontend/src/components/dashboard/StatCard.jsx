const ACCENT_STYLES = {
  violet: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/25',
  blue: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/25',
  green: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/25',
  amber: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/25',
  red: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/25',
};

const StatCard = ({ title, value, subtitle, icon: Icon, accent = 'violet' }) => {
  const iconStyle = ACCENT_STYLES[accent] || ACCENT_STYLES.violet;

  return (
    <div className="card-surface flex flex-col justify-between p-5 transition-colors duration-150 hover:border-[#334155]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[#9CA3AF]">{title}</p>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${iconStyle}`}
          >
            <Icon className="h-4.5 w-4.5" />
          </div>
        )}
      </div>
      <div className="mt-3">
        <p className="text-3xl font-bold tracking-tight text-[#F9FAFB] tabular-nums">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1 text-xs text-[#9CA3AF]">{subtitle}</p>
        )}
      </div>
    </div>
  );
};

export default StatCard;
