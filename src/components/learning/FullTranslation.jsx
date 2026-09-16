import React from 'react';

const FullTranslation = ({ text, isVisible }) => {
  if (!isVisible || !text) {
    return null;
  }

  return (
    <div className="mt-8 animate-fade-in">
      <div className="p-5 bg-card/50 border-l-4 border-primary rounded-r-lg">
        <p className="text-base leading-relaxed whitespace-pre-line">
          {text}
        </p>
      </div>
    </div>
  );
};

export default FullTranslation;
