import React from 'react';
import { X, ArrowLeft } from 'lucide-react';
import type { CategoryId } from '../data/destinations';

interface NavDrawerProps {
  open: boolean;
  bookedCount: number;
  onClose: () => void;
  onNavigateSection: (selector: string) => void;
  onJumpCategory: (cat: CategoryId) => void;
  onOpenMyTickets: () => void;
}

export const NavDrawer: React.FC<NavDrawerProps> = ({
  open,
  bookedCount,
  onClose,
  onNavigateSection,
  onJumpCategory,
  onOpenMyTickets,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-[#120c07]/96 backdrop-blur-md text-[#f0e2d4] flex flex-col justify-between p-6 sm:p-12"
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-label="القائمة الرئيسية"
    >
      <div className="flex items-center justify-between max-w-6xl w-full mx-auto">
        <span className="font-wide-brand text-3xl font-extrabold text-[#f0e2d4]">سفاري</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق القائمة"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#f0e2d4]/25 text-sm font-bold hover:border-[#c9926a] hover:text-[#c9926a] transition-colors cursor-pointer"
        >
          <span>إغلاق</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 my-auto py-8">
        <nav className="flex flex-col gap-5">
          <div className="text-xs text-[#c9926a] font-bold">أقسام الرحلة</div>
          {[
            { label: 'البداية — بوابة سفاري', target: '#top' },
            { label: 'المقدمة — روح مصر الخالدة', target: '#prologue' },
            { label: 'ثلاثة عوالم في تذكرة واحدة', target: '#why' },
            { label: 'حجز التذاكر الفوري', target: '#booking' },
          ].map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => {
                onClose();
                onNavigateSection(item.target);
              }}
              className="group flex items-center justify-between text-right font-serif-editorial text-3xl sm:text-4xl font-bold text-[#f0e2d4] hover:text-[#c9926a] transition-colors cursor-pointer border-b border-[#f0e2d4]/10 pb-3"
            >
              <span>{item.label}</span>
              <ArrowLeft className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:-translate-x-1 transition-all" />
            </button>
          ))}
        </nav>

        <div className="flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="text-xs text-[#c9926a] font-bold">تصفح التذاكر حسب الفئة</div>
            <div className="grid grid-cols-1 gap-3">
              {[
                {
                  cat: 'safari' as CategoryId,
                  title: 'رحلات السفاري والصحراء',
                  sub: 'واحة سيوة · الصحراء البيضاء · سيناء',
                },
                {
                  cat: 'historical' as CategoryId,
                  title: 'الأماكن التاريخية والأثرية',
                  sub: 'الأهرامات والمتحف الكبير · الكرنك · أبو سمبل',
                },
                {
                  cat: 'parks' as CategoryId,
                  title: 'الملاهي والمدن الترفيهية',
                  sub: 'دريم بارك · زيد بارك · مكادي أكوا بارك',
                },
              ].map((entry) => (
                <button
                  key={entry.cat}
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpCategory(entry.cat);
                  }}
                  className="p-4 rounded-xl bg-[#1c120a] border border-[#f0e2d4]/12 hover:border-[#c9926a] text-right transition-colors cursor-pointer"
                >
                  <div className="font-bold text-base text-[#f0e2d4]">{entry.title}</div>
                  <div className="text-xs text-[#f0e2d4]/60 mt-1">{entry.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMyTickets();
            }}
            className="w-full py-3.5 rounded-xl bg-[#c9926a] hover:bg-[#f0e2d4] text-[#120c07] font-extrabold text-sm transition-colors cursor-pointer"
          >
            عرض تذاكري المحجوزة {bookedCount > 0 ? `(${bookedCount})` : ''}
          </button>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#f0e2d4]/50 border-t border-[#f0e2d4]/10 pt-5">
        <span>سفاري مصر · بوابة التذاكر والرحلات السياحية</span>
        <span className="tabular-nums">الخط الساخن: 19842 · كود الخصم: SAFARI15</span>
      </div>
    </div>
  );
};
