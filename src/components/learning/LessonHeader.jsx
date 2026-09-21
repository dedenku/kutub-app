import React, { useContext } from 'react';
import { AppContext } from '../../contexts/AppContext';
import { formatArabicNumerals } from '../../lib/utils';

const LessonHeader = ({ titleArabic, title }) => {
  const { settings, arabicNumeralPreference } = useContext(AppContext);
  const pref = arabicNumeralPreference || settings?.arabicNumeralPreference || 'arabic';
  const displayTitle = titleArabic ? formatArabicNumerals(titleArabic, pref) : title;

  return (
    <header className="flex justify-center items-center mb-8">
      <h1 className="text-2xl md:text-3xl font-bold text-primary font-arabic text-center truncate">
        {displayTitle}
      </h1>
    </header>
  );
};

export default LessonHeader;
