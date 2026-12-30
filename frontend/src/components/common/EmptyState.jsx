import { Inbox } from 'lucide-react';

const EmptyState = ({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'Get started by creating your first entry.',
  action = null,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#243044] bg-[#151D2E]/50 px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#243044] bg-[#0B0F19] text-[#8B5CF6]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-[#F9FAFB]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-[#9CA3AF]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};

export default EmptyState;
