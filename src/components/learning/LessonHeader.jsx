import React from 'react';

const LessonHeader = ({ titleArabic, title }) => {
  return (
    <header className="flex justify-center items-center mb-8">
      <h1 className="text-2xl md:text-3xl font-bold text-primary font-arabic text-center truncate">
        {titleArabic || title}
      </h1>
    </header>
  );
};

export default LessonHeader;