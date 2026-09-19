import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { BookOpen } from 'lucide-react';

const markdownComponents = {
  h1: ({ node, ...props }) => (
    <h1 
      className="font-bold text-primary mt-6 mb-3 pb-2 border-b border-border/60 first:mt-0 font-sans tracking-tight" 
      style={{ fontSize: 'calc(var(--full-translation-size, 1.05rem) * 1.55)', lineHeight: '1.4' }}
      {...props} 
    />
  ),
  h2: ({ node, ...props }) => (
    <h2 
      className="font-bold text-foreground mt-5 mb-2.5 font-sans tracking-tight" 
      style={{ fontSize: 'calc(var(--full-translation-size, 1.05rem) * 1.32)', lineHeight: '1.4' }}
      {...props} 
    />
  ),
  h3: ({ node, ...props }) => (
    <h3 
      className="font-semibold text-primary/90 mt-4 mb-2 font-sans" 
      style={{ fontSize: 'calc(var(--full-translation-size, 1.05rem) * 1.15)', lineHeight: '1.4' }}
      {...props} 
    />
  ),
  p: ({ node, ...props }) => (
    <p 
      className="leading-relaxed text-foreground/90 mb-4 font-sans tracking-normal transition-all duration-200" 
      style={{ fontSize: 'var(--full-translation-size, 1.05rem)', lineHeight: '1.85' }} 
      {...props} 
    />
  ),
  blockquote: ({ node, ...props }) => (
    <blockquote 
      className="my-4 p-4 rounded-xl bg-primary/[0.04] dark:bg-primary/[0.08] border-l-4 border-primary italic text-foreground/80 font-sans" 
      style={{ fontSize: 'var(--full-translation-size, 1.05rem)', lineHeight: '1.75' }}
      {...props} 
    />
  ),
  ul: ({ node, ...props }) => (
    <ul 
      className="list-disc pl-6 mb-4 space-y-2 text-foreground/90 font-sans" 
      style={{ fontSize: 'var(--full-translation-size, 1.05rem)', lineHeight: '1.75' }} 
      {...props} 
    />
  ),
  ol: ({ node, ...props }) => (
    <ol 
      className="list-decimal pl-6 mb-4 space-y-2 text-foreground/90 font-sans" 
      style={{ fontSize: 'var(--full-translation-size, 1.05rem)', lineHeight: '1.75' }} 
      {...props} 
    />
  ),
  li: ({ node, ...props }) => (
    <li className="leading-relaxed" {...props} />
  ),
  strong: ({ node, ...props }) => (
    <strong className="font-bold text-foreground" {...props} />
  ),
  em: ({ node, ...props }) => (
    <em className="italic text-foreground/90" {...props} />
  ),
  code: ({ node, inline, ...props }) => (
    inline ? (
      <code className="px-1.5 py-0.5 rounded-md bg-muted text-primary font-mono text-sm border border-border/50" {...props} />
    ) : (
      <code className="block p-3 rounded-xl bg-muted/60 text-foreground font-mono text-sm overflow-x-auto border border-border/60 my-3" {...props} />
    )
  ),
  table: ({ node, ...props }) => (
    <div className="overflow-x-auto my-6 rounded-xl border border-border shadow-xs">
      <table className="w-full text-left border-collapse font-sans" style={{ fontSize: 'calc(var(--full-translation-size, 1.05rem) * 0.9)' }} {...props} />
    </div>
  ),
  thead: ({ node, ...props }) => (
    <thead className="bg-muted/80 text-foreground border-b border-border font-bold" {...props} />
  ),
  tbody: ({ node, ...props }) => (
    <tbody className="divide-y divide-border/60 bg-card" {...props} />
  ),
  tr: ({ node, ...props }) => (
    <tr className="hover:bg-muted/30 transition-colors" {...props} />
  ),
  th: ({ node, ...props }) => (
    <th className="p-3.5 font-bold border-b border-border text-foreground" {...props} />
  ),
  td: ({ node, ...props }) => (
    <td className="p-3.5 text-foreground/90 align-top" {...props} />
  ),
  hr: ({ node, ...props }) => (
    <hr className="my-6 border-border/60" {...props} />
  )
};

const FullTranslation = ({ text, isVisible = true }) => {
  if (!isVisible || !text) {
    return null;
  }

  return (
    <div className="w-full max-w-4xl mx-auto my-4 animate-in fade-in duration-300">
      <div className="p-6 sm:p-8 rounded-2xl bg-card border border-primary/20 shadow-xs relative overflow-hidden">
        {/* Markdown Rendered Content with remarkGfm support */}
        <div className="prose prose-neutral dark:prose-invert max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {text}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
};

export default FullTranslation;
