import React, { useId, useState } from 'react';
import { Lock, CheckCircle2 } from 'lucide-react';
import { getBookCoverBackground } from '../../utils/bookCoverThemes';

const SIZE_CONFIG = {
  xs: { width: 100, height: 145, scale: 0.5 },
  sm: { width: 120, height: 174, scale: 0.6 },
  md: { width: 150, height: 218, scale: 0.75 },
  lg: { width: 180, height: 261, scale: 0.9 },
  xl: { width: 200, height: 290, scale: 1 },
};

/**
 * Sampul buku interaktif bergaya kitab turats dengan efek 3D tilt saat hover,
 * variasi ornamen SVG (Kubah Mihrab, Medalion Syamsah, Bingkai Ukiran, Minimalis),
 * dukungan warna preset maupun manual, serta tampilan judul & pengarang Arab.
 */
const BookCover = ({
  book = {},
  size = 'md',
  onClick,
  className = '',
  interactive = true,
  badge = null,
  showStatusBadge = false,
  hasAccess = false,
}) => {
  const rawId = useId().replace(/:/g, '');
  const patternId = `pat-${rawId}`;
  const goldGradId = `gold-${rawId}`;
  const softGradId = `soft-${rawId}`;

  const [imgError, setImgError] = useState(false);

  const dims = SIZE_CONFIG[size] || SIZE_CONFIG.md;
  const titleArabic = (book.titleArabic || book.title_arabic || '').trim();
  const displayTitle = titleArabic || book.title || 'كتاب التراث';
  const isTitleArabic = Boolean(titleArabic);

  const authorArabic = (book.authorArabic || book.author_arabic || '').trim();
  const displayAuthor = authorArabic || book.author || '';
  const isAuthorArabic = Boolean(authorArabic);

  const fanLabel = book.fan || 'Kitab Kuning';
  const coverStyle = book.coverStyle || book.features?.coverStyle || 'mihrab';
  const hasCustomCover = Boolean(book.coverUrl && !imgError);
  const bgGradient = getBookCoverBackground(book.coverTheme, book.accentColor);

  const titleLen = displayTitle.length;
  const titleFontSize = isTitleArabic
    ? (titleLen > 32 ? '19px' : titleLen > 20 ? '22px' : '26px')
    : (titleLen > 30 ? '14px' : titleLen > 18 ? '16px' : '18px');

  const WrapperTag = onClick ? 'button' : 'div';

  const renderOrnamentSvg = () => (
    <svg
      width="200"
      height="290"
      viewBox="0 0 200 290"
      className="absolute left-0 top-0"
      aria-hidden="true"
    >
      <defs>
        {coverStyle === 'mihrab' && (
          <pattern id={patternId} width="20" height="28" patternUnits="userSpaceOnUse">
            <path
              d="M0 28V12Q0 2 10 2Q20 2 20 12V28"
              fill="none"
              stroke="#F6D27A"
              strokeWidth=".6"
              opacity=".08"
            />
          </pattern>
        )}
        {coverStyle === 'medallion' && (
          <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M12 2L22 12L12 22L2 12Z"
              fill="none"
              stroke="#F6D27A"
              strokeWidth=".5"
              opacity=".07"
            />
          </pattern>
        )}
        {coverStyle === 'frame' && (
          <pattern id={patternId} width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="11" cy="11" r="1.2" fill="#F6D27A" opacity=".08" />
            <path d="M11 3V19M3 11H19" stroke="#F6D27A" strokeWidth=".4" opacity=".05" />
          </pattern>
        )}
        <linearGradient id={goldGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF1C4" />
          <stop offset=".5" stopColor="#F6D27A" />
          <stop offset="1" stopColor="#C9953A" />
        </linearGradient>
        <linearGradient id={softGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".18" />
          <stop offset="1" stopColor="#fff" stopOpacity=".02" />
        </linearGradient>
      </defs>

      {coverStyle !== 'minimal' && (
        <rect width="200" height="290" fill={`url(#${patternId})`} />
      )}

      {/* Bingkai Ganda Luar */}
      <rect
        x="10"
        y="10"
        width="180"
        height="270"
        rx="4"
        fill="none"
        stroke={`url(#${goldGradId})`}
        strokeWidth="1.2"
        opacity=".9"
      />
      <rect
        x="15"
        y="15"
        width="170"
        height="260"
        rx="3"
        fill="none"
        stroke={`url(#${goldGradId})`}
        strokeWidth=".5"
        opacity=".6"
      />

      {/* Variasi 1: Kubah Mihrab */}
      {coverStyle === 'mihrab' && (
        <>
          <path
            d="M36 196V112C36 78 62 56 100 56C138 56 164 78 164 112V196Z"
            fill={`url(#${softGradId})`}
            stroke={`url(#${goldGradId})`}
            strokeWidth="1.4"
          />
          <path
            d="M43 196V113C43 83 66 64 100 64C134 64 157 83 157 113V196"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth=".6"
            opacity=".7"
          />
          <path d="M28 196H172" stroke={`url(#${goldGradId})`} strokeWidth="1.2" />
          <path d="M100 48V56" stroke={`url(#${goldGradId})`} strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}

      {/* Variasi 2: Medalion Syamsah */}
      {coverStyle === 'medallion' && (
        <>
          <circle
            cx="100"
            cy="138"
            r="64"
            fill={`url(#${softGradId})`}
            stroke={`url(#${goldGradId})`}
            strokeWidth="1.3"
          />
          <circle
            cx="100"
            cy="138"
            r="56"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth=".6"
            strokeDasharray="3 2.5"
            opacity=".75"
          />
          <rect
            x="55"
            y="93"
            width="90"
            height="90"
            rx="6"
            transform="rotate(45 100 138)"
            fill="none"
            stroke={`url(#${goldGradId})`}
            strokeWidth=".7"
            opacity=".55"
          />
          <path d="M100 62V74M100 202V214" stroke={`url(#${goldGradId})`} strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}

      {/* Variasi 3: Bingkai Ukiran Sudut */}
      {coverStyle === 'frame' && (
        <>
          {/* Ornamen 4 sudut */}
          <path d="M22 44V24H42M22 30H30V22" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.3" />
          <path d="M178 44V24H158M178 30H170V22" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.3" />
          <path d="M22 246V266H42M22 260H30V268" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.3" />
          <path d="M178 246V266H158M178 260H170V268" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.3" />
          {/* Kartus tengah */}
          <rect
            x="30"
            y="78"
            width="140"
            height="120"
            rx="14"
            fill={`url(#${softGradId})`}
            stroke={`url(#${goldGradId})`}
            strokeWidth="1"
            opacity=".85"
          />
        </>
      )}

      {/* Variasi 4: Klasik Minimalis */}
      {coverStyle === 'minimal' && (
        <>
          <path d="M44 74H156" stroke={`url(#${goldGradId})`} strokeWidth="1" opacity=".8" />
          <circle cx="100" cy="74" r="3" fill="#F6D27A" opacity=".85" />
          <path d="M44 216H156" stroke={`url(#${goldGradId})`} strokeWidth="1" opacity=".8" />
          <circle cx="100" cy="216" r="3" fill="#F6D27A" opacity=".85" />
        </>
      )}
    </svg>
  );

  return (
    <WrapperTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group/book relative flex-none select-none text-left ${onClick ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg' : ''} ${className}`}
      style={{
        width: `${dims.width}px`,
        height: `${dims.height}px`,
        perspective: interactive ? '900px' : undefined,
      }}
      aria-label={onClick ? `Buka kitab ${book.title || displayTitle}` : undefined}
    >
      {/* Tumpukan halaman kanan */}
      {interactive && (
        <div
          aria-hidden="true"
          className="absolute inset-y-[4px] right-[1px] w-[10px] rounded-r-[8px] bg-gradient-to-r from-amber-100/90 via-stone-200/95 to-amber-50/90 opacity-0 group-hover/book:opacity-100 transition-opacity duration-300 shadow-inner"
        />
      )}

      {/* Canvas 200x290 */}
      <div
        className={`relative origin-top-left overflow-hidden transition-all duration-300 ease-out ${interactive
          ? 'group-hover/book:[transform:scale(var(--book-scale))_rotateY(-11deg)_translateY(-3px)] group-active/book:[transform:scale(var(--book-scale))_rotateY(-5deg)_scale(0.98)]'
          : ''
          }`}
        style={{
          '--book-scale': dims.scale,
          position: 'absolute',
          left: 0,
          top: 0,
          width: '200px',
          height: '290px',
          transformOrigin: '0 0',
          transform: `scale(${dims.scale})`,
          borderRadius: '4px 10px 10px 4px',
          background: bgGradient,
          boxShadow: '0 14px 28px rgba(11, 27, 58, 0.34), inset 0 0 0 1px rgba(255, 255, 255, 0.08)',
        }}
      >
        {hasCustomCover ? (
          <img
            src={book.coverUrl}
            alt={book.title || displayTitle}
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <>
            {renderOrnamentSvg()}

            {/* Pencahayaan radial */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 70% 40% at 50% 42%, rgba(255,255,255,.08), transparent 70%)',
              }}
            />

            {/* Pita Pembatas Buku Emas */}
            <div
              className="absolute right-[26px] top-0 w-[13px] h-[38px] pointer-events-none"
              style={{
                background: 'linear-gradient(180deg, #FFF1C4, #E9B24A)',
                clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
              }}
            />

            {/* Label Fan / Kategori */}
            <div className="absolute left-[26px] right-[48px] top-[21px] flex items-center gap-[6px]">
              <span className="flex-1 h-[1px] bg-[#F6D27A]/55" />
              <span className="font-sans font-bold text-[7px] tracking-[0.18em] text-[#F6D27A] uppercase whitespace-nowrap truncate max-w-[110px]">
                {fanLabel}
              </span>
            </div>

            {/* Judul Kitab Arab (atau fallback Latin jika tidak tersedia) */}
            <div
              dir={isTitleArabic ? 'rtl' : 'ltr'}
              className={`absolute left-[34px] right-[34px] top-[84px] h-[112px] flex items-center justify-center text-center font-bold leading-[1.48] overflow-hidden ${isTitleArabic ? 'font-arabic' : 'font-sans'
                }`}
              style={{
                fontSize: titleFontSize,
                background: 'linear-gradient(180deg, #FFF1C4, #F6D27A 55%, #C9953A)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              <span className="line-clamp-3">{displayTitle}</span>
            </div>

            {/* Nama Pengarang Arab (atau fallback Latin jika tidak tersedia) */}
            {displayAuthor && (
              <div
                dir={isAuthorArabic ? 'rtl' : 'ltr'}
                className={`absolute left-[24px] right-[24px] bottom-[24px] text-center leading-[1.4] truncate ${isAuthorArabic
                  ? 'font-arabic font-bold text-[12px] text-[#F6D27A]/95'
                  : 'font-sans font-semibold text-[8px] tracking-[0.12em] uppercase text-[#F6D27A]/90'
                  }`}
              >
                {displayAuthor}
              </div>
            )}
          </>
        )}

        {/* Efek Punggung Buku (Spine) */}
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 bottom-0 w-[13px] pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,0,0,.52), rgba(255,255,255,.14) 60%, rgba(0,0,0,.2))',
          }}
        />

        {/* Kilau Kaca / Foil Diagonal */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${interactive ? 'opacity-80 group-hover/book:opacity-100' : 'opacity-80'
            }`}
          style={{
            background:
              'linear-gradient(115deg, rgba(255,255,255,.12), transparent 34%, transparent 72%, rgba(255,255,255,.04))',
          }}
        />

        {/* Watermark Kitab Coming Soon */}
        {book.isComingSoon && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-slate-950/30 flex items-center justify-center pointer-events-none"
          >
            <div className="-rotate-45 px-5 py-2.5 rounded-xl bg-amber-500/25 border border-amber-200/55 shadow-md text-amber-50/95 font-sans font-extrabold text-[14px] tracking-[0.16em] uppercase whitespace-nowrap backdrop-blur-[2px]">
              Segera Hadir
            </div>
          </div>
        )}

        {/* Badge Opsional */}
        {badge && (
          <div className="absolute inset-x-0 bottom-[6px] flex justify-center pointer-events-none">
            {badge}
          </div>
        )}
      </div>

      {/* Pill Label Status Akses (Mode Full Cover) */}
      {showStatusBadge && !book.isComingSoon && (
        <div className="absolute left-1/2 -translate-x-1/2 -bottom-2.5 z-20 pointer-events-none">
          {book.isFree ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide uppercase bg-emerald-600 text-white shadow-md border border-emerald-400/50 whitespace-nowrap">
              Gratis
            </span>
          ) : hasAccess ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide uppercase bg-emerald-600 text-white shadow-md border border-emerald-400/50 whitespace-nowrap">
              <CheckCircle2 className="w-2.5 h-2.5" />
              <span>Terbuka</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide uppercase bg-amber-400 text-amber-950 shadow-md border border-amber-200/70 whitespace-nowrap">
              <Lock className="w-2.5 h-2.5" />
              <span>{book.isRentalOnly ? 'Sewa' : 'Pro'}</span>
            </span>
          )}
        </div>
      )}
    </WrapperTag>
  );
};

export default BookCover;
