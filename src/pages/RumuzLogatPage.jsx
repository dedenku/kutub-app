import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home, BookMarked } from 'lucide-react';
import RumuzLogatTable from '../components/rumuz/RumuzLogatTable';

const RumuzLogatPage = () => {
  return (
    <div className="container mx-auto max-w-6xl py-4 px-3 sm:px-6 md:py-8">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground mb-6" aria-label="Breadcrumb">
        <Link to="/" className="inline-flex items-center gap-1 hover:text-primary transition-colors">
          <Home className="w-3.5 h-3.5" />
          <span>Beranda</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-foreground font-medium">Kamus Rumus Logat</span>
      </nav>

      {/* Hero Header */}


      {/* Main Content: 7-Column Table & Marji Guide */}
      <main className="w-full">
        <RumuzLogatTable />
      </main>
    </div>
  );
};

export default RumuzLogatPage;
