import React from 'react';
import { Link } from 'react-router-dom';
import { appConfig } from '../../config/app-config';

const Footer = () => {
  return (
    <footer className="bg-background border-t border-border mt-20 pt-16 pb-8">
      <div className="container mx-auto px-6 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-12 lg:gap-8 mb-16">
          
          {/* Brand Column */}
          <div className="md:col-span-2 lg:col-span-2">
            <Link to="/" className="inline-block mb-6">
              <h3 className="text-3xl font-black text-primary tracking-tight">
                {appConfig.appName}
              </h3>
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed max-w-sm mb-8">
              Platform interaktif modern untuk memfasilitasi pembelajaran membaca, menerjemahkan, dan memahami literatur kitab kuning secara komprehensif.
            </p>
            
            {/* Social Links */}
            <div className="flex items-center gap-4">
              <a href="#" aria-label="Github" className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-colors shadow-sm">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z" /></svg>
              </a>
              <a href="#" aria-label="Twitter" className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-colors shadow-sm">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
              </a>
              <a href="#" aria-label="Instagram" className="w-10 h-10 rounded-full bg-secondary/50 flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-colors shadow-sm">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
              </a>
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="font-bold text-foreground mb-6 uppercase tracking-wider text-xs">Produk</h4>
            <ul className="space-y-4">
              <li><Link to="/" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium">Beranda Belajar</Link></li>
              <li><Link to="/rumus-logat" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium">Kamus Rumus Logat</Link></li>
              <li><Link to="/panduan-penggunaan" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium">Cara Penggunaan</Link></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium cursor-default">Katalog Kitab</a></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium cursor-default">Pembaruan Fitur</a></li>
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="font-bold text-foreground mb-6 uppercase tracking-wider text-xs">Perusahaan</h4>
            <ul className="space-y-4">
              <li><Link to="/tentang-kami" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium">Tentang Kami</Link></li>
              <li><Link to="/dukung-kami" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium">Dukung Kami / Donasi</Link></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium cursor-default">Kontak Tim</a></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium cursor-default">Karier</a></li>
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="font-bold text-foreground mb-6 uppercase tracking-wider text-xs">Legalitas</h4>
            <ul className="space-y-4">
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium cursor-default">Syarat & Ketentuan</a></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium cursor-default">Kebijakan Privasi</a></li>
              <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors text-sm font-medium cursor-default">Lisensi Konten</a></li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="border-t border-border pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-sm text-muted-foreground text-center md:text-left font-medium">
            &copy; {new Date().getFullYear()} {appConfig.appName}. Didedikasikan untuk pendidikan.
          </p>
          
          <div className="flex items-center gap-6">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-2 bg-secondary/50 px-3 py-1.5 rounded-full border border-border/50">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Sistem Berjalan Normal
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
