import React, { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Star,
  Ticket,
  ShieldCheck,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  DESTINATIONS,
  GOVERNORATES,
  formatEGP,
  type CategoryId,
  type Destination,
} from '../data/destinations';

interface BookingSectionProps {
  activeCategory: CategoryId;
  onCategoryChange: (cat: CategoryId) => void;
  onSelectDestination: (dest: Destination) => void;
  onOpenMyTickets: () => void;
  bookedCount: number;
}

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'all', label: 'جميع الوجهات' },
  { id: 'safari', label: 'السفاري والصحراء' },
  { id: 'historical', label: 'الأماكن التاريخية' },
  { id: 'parks', label: 'الملاهي والترفيه' },
];

type SortOption = 'popular' | 'price-asc' | 'rating-desc';

export const BookingSection: React.FC<BookingSectionProps> = ({
  activeCategory,
  onCategoryChange,
  onSelectDestination,
  onOpenMyTickets,
  bookedCount,
}) => {
  const [governorate, setGovernorate] = useState<string>('كل المحافظات');
  const [query, setQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = DESTINATIONS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (governorate !== 'كل المحافظات' && item.governorate !== governorate) return false;
      if (q) {
        const hay = `${item.title} ${item.subtitle} ${item.governorate} ${item.categoryLabel} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.basePrice - b.basePrice);
    }
    if (sortBy === 'rating-desc') {
      return [...list].sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
    }
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [activeCategory, governorate, query, sortBy]);

  const resetFilters = () => {
    onCategoryChange('all');
    setGovernorate('كل المحافظات');
    setQuery('');
    setSortBy('popular');
  };

  return (
    <section
      id="booking"
      className="relative z-10 bg-[#120c07] text-[#f0e2d4] pt-20 pb-24 px-4 sm:px-8 lg:px-14"
    >
      <div className="max-w-[1320px] mx-auto">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 border-b border-[#f0e2d4]/12">
          <div className="max-w-2xl">
            <div className="dot-label text-[#c9926a] mb-4">حجز تذاكر مصر الفوري</div>
            <h2
              className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.12] text-[#f0e2d4]"
              style={{ textWrap: 'balance' }}
            >
              اختر وجهتك واحجز تذكرتك في دقيقة واحدة
            </h2>
            <p className="mt-4 text-base text-[#f0e2d4]/75 leading-relaxed max-w-xl">
              تذاكر إلكترونية معتمدة لأفضل رحلات السفاري الصحراوية، المعالم الأثرية الخالدة، وأشهر
              مدن الملاهي والألعاب المائية في مصر مع تأكيد فوري بالجنيه المصري.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div className="text-right">
              <div className="text-xs text-[#f0e2d4]/55">كود الخصم الترحيبي</div>
              <div className="text-sm font-bold text-[#c9926a] tracking-wider tabular-nums mt-0.5">
                SAFARI15 · خصم 15%
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenMyTickets}
              className="inline-flex items-center gap-2.5 px-5 py-3 rounded-lg border border-[#f0e2d4]/20 bg-[#1c120a] hover:border-[#c9926a] text-[#f0e2d4] text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Ticket className="w-4 h-4 text-[#c9926a]" />
              <span>تذاكري المحجوزة</span>
              {bookedCount > 0 && (
                <span className="text-[#c9926a] tabular-nums">({bookedCount})</span>
              )}
            </button>
          </div>
        </div>

        {/* Interactive Controls Bar (Segmented Tabs + Governorate + Search + Sort) */}
        <div className="py-8 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Category Segmented Filter */}
          <div
            role="tablist"
            aria-label="تصنيف الوجهات"
            className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#1c120a] border border-[#f0e2d4]/10"
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCategoryChange(cat.id)}
                  className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#c9926a] text-[#120c07]'
                      : 'text-[#f0e2d4]/75 hover:text-[#f0e2d4] hover:bg-[#29190c]/60'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search, Governorate & Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#f0e2d4]/45 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن الأهرامات، سيوة، دريم بارك..."
                aria-label="ابحث عن وجهة سياحية"
                className="w-full h-11 pr-10 pl-4 rounded-lg bg-[#1c120a] border border-[#f0e2d4]/15 text-sm text-[#f0e2d4] placeholder:text-[#f0e2d4]/40 focus:outline-none focus:border-[#c9926a]"
              />
            </div>

            <select
              value={governorate}
              onChange={(e) => setGovernorate(e.target.value)}
              aria-label="تصفية حسب المحافظة"
              className="h-11 px-3.5 rounded-lg bg-[#1c120a] border border-[#f0e2d4]/15 text-sm text-[#f0e2d4] focus:outline-none focus:border-[#c9926a] cursor-pointer"
            >
              {GOVERNORATES.map((g) => (
                <option key={g} value={g} className="bg-[#1c120a] text-[#f0e2d4]">
                  {g}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="ترتيب الوجهات"
              className="h-11 px-3.5 rounded-lg bg-[#1c120a] border border-[#f0e2d4]/15 text-sm text-[#f0e2d4] focus:outline-none focus:border-[#c9926a] cursor-pointer"
            >
              <option value="popular" className="bg-[#1c120a] text-[#f0e2d4]">
                الأكثر طلباً
              </option>
              <option value="price-asc" className="bg-[#1c120a] text-[#f0e2d4]">
                الأقل سعراً أولاً
              </option>
              <option value="rating-desc" className="bg-[#1c120a] text-[#f0e2d4]">
                الأعلى تقييماً
              </option>
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-6 flex items-center justify-between text-xs text-[#f0e2d4]/60">
          <span className="tabular-nums">عرض {filtered.length} وجهة متاحة للحجز الفوري</span>
          {(activeCategory !== 'all' || governorate !== 'كل المحافظات' || query.trim() !== '') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-[#c9926a] hover:text-[#f0e2d4] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط البحث</span>
            </button>
          )}
        </div>

        {/* Destinations Grid */}
        {filtered.length === 0 ? (
          <div className="py-20 text-center border border-[#f0e2d4]/10 rounded-xl bg-[#1c120a]/60">
            <p className="font-serif-editorial text-2xl text-[#f0e2d4]">
              لم نعثر على وجهات مطابقة لخيارات البحث الحالية
            </p>
            <p className="mt-2 text-sm text-[#f0e2d4]/65">
              جرّب تغيير المحافظة أو تصفح جميع وجهات السفاري والملاهي والأماكن التاريخية.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 px-6 py-2.5 rounded-lg bg-[#c9926a] text-[#120c07] font-bold text-sm hover:bg-[#f0e2d4] transition-colors cursor-pointer"
            >
              عرض كل الوجهات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((dest) => {
              const imgFailed = brokenImages[dest.id];
              return (
                <article
                  key={dest.id}
                  className="group flex flex-col rounded-xl overflow-hidden bg-[#1a110a] border border-[#f0e2d4]/10 hover:border-[#c9926a]/45 transition-colors"
                >
                  {/* 4:3 Media Frame with Zero-Broken-Image Fallback */}
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#29190c]">
                    {!imgFailed ? (
                      <img
                        src={dest.image}
                        alt={dest.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [dest.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#29190c] to-[#120c07]">
                        <MapPin className="w-8 h-8 text-[#c9926a] mb-2" />
                        <span className="font-serif-editorial text-xl text-[#f0e2d4]">
                          {dest.title}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#120c07]/80 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-3.5 right-4 left-4 flex items-center justify-between text-xs text-[#f0e2d4]/90">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#c9926a]" />
                        {dest.governorate}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums font-bold">
                        <Star className="w-3.5 h-3.5 text-[#c9926a] fill-[#c9926a]" />
                        {dest.rating.toFixed(1)}
                        <span className="text-[#f0e2d4]/60 font-normal">
                          ({dest.reviewsCount})
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Card Body — Clean Unboxed Metadata */}
                  <div className="flex flex-col flex-1 p-6">
                    <div className="flex items-center gap-2 text-xs text-[#c9926a] font-semibold">
                      <span>{dest.categoryLabel}</span>
                      <span aria-hidden="true" className="text-[#f0e2d4]/30">
                        ·
                      </span>
                      <span className="text-[#f0e2d4]/65 font-normal inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {dest.duration}
                      </span>
                    </div>

                    <h3 className="mt-2 font-serif-editorial text-2xl font-bold text-[#f0e2d4] leading-snug">
                      {dest.title}
                    </h3>

                    <p className="mt-2.5 text-sm text-[#f0e2d4]/70 leading-relaxed line-clamp-2">
                      {dest.description}
                    </p>

                    <ul className="mt-4 space-y-1.5 text-xs text-[#f0e2d4]/65 border-t border-[#f0e2d4]/10 pt-4">
                      {dest.highlights.slice(0, 2).map((h, idx) => (
                        <li key={idx} className="leading-relaxed">
                          — {h}
                        </li>
                      ))}
                    </ul>

                    {/* Pricing & CTA Row */}
                    <div className="mt-auto pt-5 flex items-end justify-between gap-4 border-t border-[#f0e2d4]/10 mt-5">
                      <div>
                        <div className="text-[11px] text-[#f0e2d4]/50">تبدأ التذكرة من</div>
                        <div className="text-xl font-extrabold text-[#f0e2d4] tabular-nums">
                          {formatEGP(dest.basePrice)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectDestination(dest)}
                        className="px-5 py-2.5 rounded-lg bg-[#c9926a] hover:bg-[#f0e2d4] text-[#120c07] text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        احجز التذكرة
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Proof & Assurance Strip (3 concise guarantees) */}
        <div className="mt-16 pt-12 border-t border-[#f0e2d4]/12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <Ticket className="w-5 h-5 text-[#c9926a] shrink-0 mt-1" />
            <div>
              <h4 className="font-bold text-base text-[#f0e2d4]">تذكرة إلكترونية فورية برمز QR</h4>
              <p className="mt-1 text-sm text-[#f0e2d4]/65 leading-relaxed">
                تصدر تذكرتك مباشرة فور إتمام الحجز وقابلة للطباعة أو العرض مباشرة من هاتفك عند البوابة.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <ShieldCheck className="w-5 h-5 text-[#c9926a] shrink-0 mt-1" />
            <div>
              <h4 className="font-bold text-base text-[#f0e2d4]">إلغاء وتعديل مرن ومجاني</h4>
              <p className="mt-1 text-sm text-[#f0e2d4]/65 leading-relaxed">
                يمكنك تعديل موعد الزيارة أو إلغاء التذكرة مجاناً حتى 24 ساعة قبل انطلاق الرحلة.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <Sparkles className="w-5 h-5 text-[#c9926a] shrink-0 mt-1" />
            <div>
              <h4 className="font-bold text-base text-[#f0e2d4]">أسعار رسمية شاملة وخيارات VIP</h4>
              <p className="mt-1 text-sm text-[#f0e2d4]/65 leading-relaxed">
                لا رسوم خفية؛ اختر بين التذكرة العادية أو المسار السريع VIP أو الباقة العائلية الموفرة.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
