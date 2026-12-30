import { PieChart as PieChartIcon } from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { STATUS_STYLES } from '../../utils/constants';

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-[#243044] bg-[#0B0F19] px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-[#F9FAFB]">{item.status}</p>
      <p className="mt-0.5 text-[#9CA3AF]">
        {item.count} {item.count === 1 ? 'application' : 'applications'}
      </p>
    </div>
  );
};

const StatusChart = ({ data = [] }) => {
  const activeSegments = data.filter((item) => item.count > 0);
  const total = activeSegments.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="card-surface flex h-full flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#F9FAFB]">
            Status Distribution
          </h2>
          <p className="text-xs text-[#9CA3AF]">
            Breakdown across all application stages
          </p>
        </div>
        <div className="rounded-lg border border-[#243044] bg-[#0B0F19] p-2 text-[#8B5CF6]">
          <PieChartIcon className="h-4 w-4" />
        </div>
      </div>

      {total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <p className="text-sm font-medium text-[#9CA3AF]">
            No application data yet
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Add applications to visualize your pipeline breakdown.
          </p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center gap-5 sm:flex-row">
          <div className="h-52 w-full sm:w-1/2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeSegments}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                  stroke="#151D2E"
                  strokeWidth={2}
                >
                  {activeSegments.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_STYLES[entry.status]?.chart || '#6B7280'}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-2.5 sm:w-1/2 sm:grid-cols-1">
            {data.map((entry) => {
              const color = STATUS_STYLES[entry.status]?.chart || '#6B7280';
              const percentage =
                total > 0 ? Math.round((entry.count / total) * 100) : 0;

              return (
                <li
                  key={entry.status}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="flex items-center gap-2 text-[#9CA3AF]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="truncate">{entry.status}</span>
                  </span>
                  <span className="font-medium text-[#F9FAFB] tabular-nums">
                    {entry.count}{' '}
                    <span className="text-xs text-[#6B7280]">({percentage}%)</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default StatusChart;
