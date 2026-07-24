import React from 'react';

const LoadingSpinner = () => {
  return (
    <div className="flex items-center justify-center w-full h-full min-h-[200px]">
      <div className="w-8 h-8 border-4 border-accent/30 border-t-accent rounded-full animate-spin"></div>
    </div>
  );
};

export default LoadingSpinner;
