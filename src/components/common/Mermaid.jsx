import React, { useEffect, useRef, useContext, useState } from 'react';
import { AppContext } from '../../contexts/AppContext';

export const Mermaid = ({ chart, className }) => {
  const containerRef = useRef(null);
  const { theme } = useContext(AppContext);
  const [svg, setSvg] = useState('');

  useEffect(() => {
    let isCancelled = false;
    const isDark = document.documentElement.classList.contains('dark');

    const renderChart = async () => {
      if (containerRef.current && chart) {
        try {
          // Dynamic import mermaid agar library raksasa (1.2MB + KaTeX + Cytoscape)
          // tidak ditarik ke dalam bundle utama aplikasi
          const { default: mermaid } = await import('mermaid');
          if (isCancelled) return;

          mermaid.initialize({
            startOnLoad: false,
            theme: isDark ? 'dark' : 'default',
            securityLevel: 'loose',
          });

          // Generate a unique ID for the mermaid chart
          const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
          const { svg: renderedSvg } = await mermaid.render(id, chart);
          if (!isCancelled) {
            setSvg(renderedSvg);
          }
        } catch (error) {
          console.error("Mermaid parsing error", error);
        }
      }
    };

    renderChart();
    return () => { isCancelled = true; };
  }, [chart, theme]);

  return (
    <div 
      ref={containerRef} 
      className={`mermaid flex justify-center my-6 ${className || ''}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

export default Mermaid;
