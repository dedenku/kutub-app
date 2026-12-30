import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import UserProfileMenu from '../profile/UserProfileMenu';
import { NotificationBell } from '../notifications';
import { appConfig } from '../../config/app-config';

const navLinks = [
  { path: '/', label: 'Perpustakaan' },
  { path: '/katalog', label: 'Katalog & Harga' },
  { path: '/flashcard', label: 'Flashcard' },
  { path: '/arcade', label: 'Arcade 3D' },
  { path: '/blog', label: 'Blog' },
  { path: '/panduan-penggunaan', label: 'Panduan' },
  { path: '/tentang-kami', label: 'Tentang Kami' },
];

const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const location = useLocation();
  const isOnHomepage = location.pathname === '/';
  const isOnLearningPage = location.pathname.startsWith('/book');

  // Efek untuk deteksi scroll di homepage
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Efek untuk menutup menu mobile saat navigasi
  useEffect(() => {
    if (isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
    }
  }, [location.pathname, location.hash]);

  // Kelas untuk link navigasi (Desktop & Mobile)
  const getNavLinkClasses = (path, isActive, isMobile = false) => {
    const baseClasses = isMobile
      ? 'block py-4 text-center text-xl transition-colors'
      : 'px-4 py-2 text-sm font-medium transition-colors duration-300';

    const activeClasses = isMobile
      ? 'font-bold text-primary'
      : 'font-semibold text-foreground';

    const inactiveClasses = isMobile
      ? 'text-foreground/70 hover:text-foreground'
      : 'text-foreground/60 hover:text-foreground';

    if (isOnLearningPage) return `${baseClasses} ${inactiveClasses} `;

    if (path === '/#lessons-anchor') {
      const isPelajaranActive = isOnHomepage && isScrolled;
      return `${baseClasses} ${isPelajaranActive ? activeClasses : inactiveClasses} `;
    }

    return `${baseClasses} ${isActive ? activeClasses : inactiveClasses} `;
  };

  if (isOnLearningPage) return null;

  const headerContainerClasses = `
    sticky top-0 z-[60] w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-transform duration-300 ease-in-out
  `;

  return (
    <>
      <header className={headerContainerClasses}>
        <nav className="container mx-auto px-4 py-3">
          <div className="flex justify-between items-center">
            {/* Logo */}
            <Link to="/" className="text-2xl font-bold text-primary hover:text-primary/90 transition-colors">
              {appConfig.appName}
            </Link>

            {/* Kontrol Sisi Kanan (Desktop) */}
            <div className="hidden md:flex items-center gap-2">
              {/* Navigasi Desktop */}
              <div className="flex items-center">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    className={({ isActive }) => getNavLinkClasses(link.path, isActive)}
                  >
                    {link.label}
                  </NavLink>
                ))}
              </div>

              <div className="h-4 w-[1px] bg-border mx-1" />

              <div className="flex items-center gap-1.5">
                <NotificationBell />
                <UserProfileMenu />
              </div>
            </div>

            {/* Tombol Menu Mobile & Auth */}
            <div className="md:hidden flex items-center gap-2">
              <NotificationBell />
              <UserProfileMenu />
              <button
                className="p-2 text-foreground"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Buka menu"
              >
                <svg className="h-6 w-6 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
                </svg>
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Overlay Menu Mobile */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/70 backdrop-blur-lg animate-fade-in"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="absolute top-0 right-0 bottom-0 w-64 bg-background border-l border-border shadow-xl p-6 flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-end mb-8">
              <button onClick={() => setIsMobileMenuOpen(false)} aria-label="Tutup menu">
                <svg className="h-7 w-7 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <nav className="flex flex-col space-y-4 flex-grow">
              {navLinks.map(link => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) => getNavLinkClasses(link.path, isActive, true)}
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
