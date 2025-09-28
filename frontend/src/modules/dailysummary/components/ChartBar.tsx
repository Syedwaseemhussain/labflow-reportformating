interface ChartBarProps {
  label: string;
  value: number;
  maxValue: number;
  color?: string;
}

export const ChartBar: React.FC<ChartBarProps> = ({ label, value, maxValue, color = "bg-blue-600" }) => {
  const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;

  return (
    <div className="flex items-center mb-3">
      {/* Label (wrap with tooltip) */}
      <span
        className="text-sm text-gray-700 mr-3 break-words"
        title={label}
      >
        {label}
      </span>

      {/* Progress Bar */}
      <div className="flex-1 mx-3 bg-gray-200 rounded-full h-3 overflow-hidden">
        <div
          className={`h-3 ${color}`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>

      {/* Value */}
      <span className="w-10 text-right text-sm font-medium text-gray-800">
        {value}
      </span>
    </div>
  );
};

