import { BarChart3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const value = payload[0].value;
  return (
    <div className="rounded-lg border border-[#243044] bg-[#0B0F19] px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-[#F9FAFB]">{label}</p>
      <p className="mt-0.5 text-[#A78BFA]">
        {value} {value === 1 ? 'application' : 'applications'}
      </p>
    </div>
  );
};

const ActivityChart = ({ data = [] }) => {
  const hasActivity = data.some((item) => item.count > 0);

  return (
    <div className="card-surface flex h-full flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#F9FAFB]">
            Monthly Activity
          </h2>
          <p className="text-xs text-[#9CA3AF]">
            Applications submitted over the last 6 months
          </p>
        </div>
        <div className="rounded-lg border border-[#243044] bg-[#0B0F19] p-2 text-[#3B82F6]">
          <BarChart3 className="h-4 w-4" />
        </div>
      </div>

      {!hasActivity ? (
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <p className="text-sm font-medium text-[#9CA3AF]">
            No recent activity recorded
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Your monthly application volume will appear here once you start applying.
          </p>
        </div>
      ) : (
        <div className="h-56 w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#243044"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: '#243044', opacity: 0.35 }}
              />
              <Bar
                dataKey="count"
                fill="#8B5CF6"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default ActivityChart;
