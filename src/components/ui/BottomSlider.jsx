import React, { useState, useEffect } from 'react';

const BottomSlider = ({ sliderState, onClose }) => {
  const { isOpen, title, content, type } = sliderState || {};
  const [isShowing, setIsShowing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // When the slider is told to open, we mount it and then trigger the animation
      const timer = setTimeout(() => setIsShowing(true), 10);
      return () => clearTimeout(timer);
    }
    // No need for an else, closing is handled by handleClose
  }, [isOpen]);

  const handleClose = () => {
    // Trigger the exit animation
    setIsShowing(false);
    // Wait for the animation to finish before calling the parent's onClose
    setTimeout(() => {
      onClose();
    }, 300); // This duration must match the transition duration in the className
  };

  if (!isOpen) {
    return null;
  }

  const direction = type === 'irab' ? 'rtl' : 'ltr';
  const fontClass = type === 'irab' ? 'font-arabic' : 'font-sans';
  const sizeStyle = type === 'irab' ? { fontSize: 'var(--irab-font-size)' } : {};

  return (
    <div
      onClick={handleClose}
      className={`fixed inset-0 bg-black z-[150] flex justify-center items-end transition-opacity duration-300 ease-in-out ${isShowing ? 'bg-opacity-50' : 'bg-opacity-0'}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl bg-white dark:bg-gray-800 rounded-t-2xl shadow-2xl p-6 transform transition-transform duration-300 ease-in-out ${isShowing ? 'translate-y-0' : 'translate-y-full'}`}
      >
        <div className="flex justify-between items-center mb-4">
          {type === 'irab' ? (
            <>
              <button onClick={handleClose} className="text-2xl text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">&times;</button>
              <h2 dir={direction} className={`text-2xl font-bold text-primary ${fontClass} ${type === 'irab' ? 'text-right' : ''} flex-grow`} style={type === 'irab' ? { ...sizeStyle, textAlign: 'right' } : {}}>{title}</h2>
            </>
          ) : (
            <>
              <h2 dir={direction} className={`text-2xl font-bold text-primary ${fontClass}`}>{title}</h2>
              <button onClick={handleClose} className="text-2xl text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">&times;</button>
            </>
          )}
        </div>
        <div className={`prose dark:prose-invert max-w-none ${fontClass}`} style={sizeStyle}>
          {content}
          {type === 'irab' && sliderState.kamus && (
            <div className="mt-6 font-sans">
              <div className="bg-primary/5 rounded-xl border border-primary/20 p-4 flex flex-col gap-3 shadow-sm">
                {(() => {
                  const kamusText = sliderState.kamus;
                  const colonIndex = kamusText.indexOf(':');
                  
                  const containsArabic = (str) => /[\u0600-\u06FF]/.test(str);

                  if (colonIndex !== -1) {
                    const arabicPart = kamusText.substring(0, colonIndex).trim();
                    const latinPart = kamusText.substring(colonIndex + 1).trim();
                    return (
                      <>
                        {arabicPart && (
                          <div dir="rtl" className="font-arabic text-2xl text-right text-primary">
                            {arabicPart}
                          </div>
                        )}
                        {latinPart && (
                          <div dir="ltr" className="text-muted-foreground leading-relaxed whitespace-pre-wrap text-left" style={{ fontSize: 'var(--accordion-content-size)' }}>
                            {latinPart}
                          </div>
                        )}
                      </>
                    );
                  } else {
                    if (containsArabic(kamusText)) {
                      return (
                        <div dir="rtl" className="font-arabic text-2xl text-right text-primary">
                          {kamusText.trim()}
                        </div>
                      );
                    } else {
                      return (
                        <div dir="ltr" className="text-muted-foreground leading-relaxed whitespace-pre-wrap text-left" style={{ fontSize: 'var(--accordion-content-size)' }} dangerouslySetInnerHTML={{ __html: kamusText }} />
                      );
                    }
                  }
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BottomSlider;