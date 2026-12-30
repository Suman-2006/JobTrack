import { STATUS_STYLES } from '../../utils/constants';

const StatusBadge = ({ status, label = null }) => {
  if (!status) return null;
  const style = STATUS_STYLES[status] || STATUS_STYLES.Withdrawn;
  const text = label || (status.charAt(0).toUpperCase() + status.slice(1));

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {text}
    </span>
  );
};

export default StatusBadge;
