import React from 'react';

const StatusBadge = ({ status }) => {
  const baseClasses = "px-3 py-1 rounded-full text-xs font-medium capitalize inline-flex items-center justify-center";
  const statusClasses = {
    new: "badge-new",
    contacted: "badge-contacted",
    qualified: "badge-qualified",
    proposal: "badge-proposal",
    won: "badge-won",
    lost: "badge-lost"
  };

  const currentClass = statusClasses[status?.toLowerCase()] || "bg-gray-100 text-gray-700";

  return (
    <span className={`${baseClasses} ${currentClass}`}>
      {status}
    </span>
  );
};

export default StatusBadge;
