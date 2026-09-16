import React from 'react';
import { MDXProvider } from '@mdx-js/react';
import Mermaid from './Mermaid';

// Define custom components for standard MDX HTML elements
const components = {
  h1: (props) => <h1 className="text-3xl font-bold mt-8 mb-4 text-primary" {...props} />,
  h2: (props) => <h2 className="text-2xl font-semibold mt-6 mb-3 text-secondary-foreground" {...props} />,
  h3: (props) => <h3 className="text-xl font-medium mt-4 mb-2" {...props} />,
  p: (props) => <p className="mb-4 leading-relaxed text-foreground/90" {...props} />,
  ul: (props) => <ul className="list-disc pl-6 mb-4 space-y-2" {...props} />,
  ol: (props) => <ol className="list-decimal pl-6 mb-4 space-y-2" {...props} />,
  li: (props) => <li className="text-foreground/90" {...props} />,
  a: (props) => <a className="text-primary hover:underline" {...props} />,
  blockquote: (props) => <blockquote className="border-l-4 border-primary/50 pl-4 italic my-4 text-muted-foreground" {...props} />,
  code: (props) => {
    const { className, children } = props;
    console.log("MDX code block props:", { className, children });
    if (className && typeof className === 'string' && className.includes('mermaid')) {
      return <Mermaid chart={String(children).trim()} />;
    }
    return <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono text-primary" {...props} />;
  },
  pre: (props) => {
    // If the child is a Mermaid code block, dont wrap it in <pre>
    const childProps = props?.children?.props;
    if (childProps && childProps.className && childProps.className.includes('mermaid')) {
      // Just render the Mermaid component directly, bypassing the `code` mapper
      return <Mermaid chart={String(childProps.children).trim()} />;
    }
    return <pre className="bg-muted p-4 rounded-lg overflow-x-auto mb-4 text-sm font-mono text-muted-foreground" {...props} />;
  },
  table: (props) => <div className="overflow-x-auto mb-4"><table className="w-full text-left border-collapse" {...props} /></div>,
  th: (props) => <th className="border-b-2 border-border p-3 font-semibold" {...props} />,
  td: (props) => <td className="border-b border-border p-3" {...props} />,
  hr: () => <hr className="my-8 border-border" />
};

export const MdxRenderer = ({ Component }) => {
  if (!Component) return null;
  
  return (
    <div className="mdx-content w-full" dir="ltr">
      <MDXProvider components={components}>
        <Component />
      </MDXProvider>
    </div>
  );
};

export default MdxRenderer;
