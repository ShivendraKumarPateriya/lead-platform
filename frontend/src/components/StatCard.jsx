import React from 'react';

const StatCard = ({ icon, label, value, trend }) => {
  return (
    <div className="bg-surface border border-border p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-4">
        {icon && (
          <div className="p-3 bg-accent-lt text-accent rounded-full flex items-center justify-center">
            {icon}
          </div>
        )}
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <div className="flex items-baseline gap-2 mt-1">
            <h3 className="text-2xl font-bold text-primary">{value}</h3>
            {trend && (
              <span className={`text-xs font-medium ${trend > 0 ? 'text-success' : 'text-danger'}`}>
                {trend > 0 ? '+' : ''}{trend}%
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatCard;
