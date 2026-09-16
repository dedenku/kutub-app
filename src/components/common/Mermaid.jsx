import React, { useEffect, useRef, useContext, useState } from 'react';
import mermaid from 'mermaid';
import { AppContext } from '../../contexts/AppContext';

export const Mermaid = ({ chart, className }) => {
  const containerRef = useRef(null);
  const { theme } = useContext(AppContext);
  const [svg, setSvg] = useState('');

  useEffect(() => {
    // Determine the active theme class from document, or use the context's theme
    const isDark = document.documentElement.classList.contains('dark');
    
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? 'dark' : 'default',
      securityLevel: 'loose',
    });

    const renderChart = async () => {
      if (containerRef.current && chart) {
        try {
          // Generate a unique ID for the mermaid chart
          const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
          const { svg } = await mermaid.render(id, chart);
          setSvg(svg);
        } catch (error) {
          console.error("Mermaid parsing error", error);
        }
      }
    };

    renderChart();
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
