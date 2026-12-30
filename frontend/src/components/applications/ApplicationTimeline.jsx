import { Check, Clock, XCircle } from 'lucide-react';
import { TIMELINE_ORDER } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

const ApplicationTimeline = ({ currentStatus, statusHistory = [] }) => {
  const isRejected = currentStatus === 'Rejected';
  const isWithdrawn = currentStatus === 'Withdrawn';

  const historyByStatus = new Map();
  for (const entry of statusHistory) {
    historyByStatus.set(entry.status, entry);
  }

  const currentIdx = TIMELINE_ORDER.indexOf(currentStatus);

  return (
    <div className="space-y-6">
      {/* Horizontal / scrollable progress tracker */}
      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-[640px] items-start justify-between gap-2">
          {TIMELINE_ORDER.map((stage, index) => {
            const historyEntry = historyByStatus.get(stage);
            const reached =
              Boolean(historyEntry) ||
              (currentIdx !== -1 && index <= currentIdx);
            const isCurrent = stage === currentStatus;

            return (
              <div
                key={stage}
                className="relative flex flex-1 flex-col items-center text-center"
              >
                {index < TIMELINE_ORDER.length - 1 && (
                  <div
                    className={`absolute top-4 left-1/2 h-0.5 w-full ${
                      currentIdx > index || historyByStatus.has(TIMELINE_ORDER[index + 1])
                        ? 'bg-[#8B5CF6]'
                        : 'bg-[#243044]'
                    }`}
                    aria-hidden="true"
                  />
                )}

                <div
                  className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'border-[#8B5CF6] bg-[#8B5CF6] text-white shadow-md shadow-[#8B5CF6]/30'
                      : reached
                      ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#4ADE80]'
                      : 'border-[#243044] bg-[#0B0F19] text-[#6B7280]'
                  }`}
                >
                  {reached && !isCurrent ? (
                    <Check className="h-4 w-4" />
                  ) : isCurrent ? (
                    <Clock className="h-3.5 w-3.5" />
                  ) : (
                    index + 1
                  )}
                </div>

                <p
                  className={`mt-2 text-xs font-medium ${
                    isCurrent
                      ? 'text-[#F9FAFB]'
                      : reached
                      ? 'text-[#D1D5DB]'
                      : 'text-[#6B7280]'
                  }`}
                >
                  {stage}
                </p>

                {historyEntry && (
                  <p className="mt-0.5 text-[10px] text-[#9CA3AF]">
                    {formatDate(historyEntry.timestamp)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {(isRejected || isWithdrawn) && (
        <div
          className={`flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm ${
            isRejected
              ? 'border-[#EF4444]/30 bg-[#EF4444]/10 text-[#FCA5A5]'
              : 'border-[#6B7280]/30 bg-[#6B7280]/15 text-[#D1D5DB]'
          }`}
        >
          <XCircle className="h-4.5 w-4.5 shrink-0" />
          <span>
            This application is currently marked as <strong>{currentStatus}</strong>
            {historyByStatus.get(currentStatus)
              ? ` on ${formatDate(historyByStatus.get(currentStatus).timestamp)}.`
              : '.'}
          </span>
        </div>
      )}

      {/* Detailed Activity Log */}
      {statusHistory.length > 0 && (
        <div className="border-t border-[#243044]/70 pt-4">
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Status History
          </h4>
          <ol className="space-y-3">
            {[...statusHistory].reverse().map((item, idx) => (
              <li
                key={`${item.status}-${idx}`}
                className="flex items-start justify-between gap-4 rounded-lg border border-[#243044]/60 bg-[#0B0F19]/50 px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-[#F9FAFB]">{item.status}</p>
                  {item.note && (
                    <p className="mt-0.5 text-xs text-[#9CA3AF]">{item.note}</p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-[#6B7280] tabular-nums">
                  {new Date(item.timestamp).toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
};

export default ApplicationTimeline;
