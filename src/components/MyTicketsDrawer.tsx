import React from 'react';
import { X, Ticket, Trash2, Calendar, Eye } from 'lucide-react';
import { formatEGP, type BookedTicket } from '../data/destinations';

interface MyTicketsDrawerProps {
  open: boolean;
  tickets: BookedTicket[];
  onClose: () => void;
  onViewTicket: (ticket: BookedTicket) => void;
  onCancelTicket: (bookingCode: string) => void;
}

export const MyTicketsDrawer: React.FC<MyTicketsDrawerProps> = ({
  open,
  tickets,
  onClose,
  onViewTicket,
  onCancelTicket,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex justify-end bg-black/70 backdrop-blur-sm"
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-label="تذاكري المحجوزة"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md h-full bg-[#150e09] border-r border-[#f0e2d4]/15 text-[#f0e2d4] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#f0e2d4]/12 bg-[#120c07]">
          <div className="flex items-center gap-2.5">
            <Ticket className="w-5 h-5 text-[#c9926a]" />
            <h3 className="font-serif-editorial text-2xl font-bold">تذاكري المحجوزة</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق قائمة التذاكر"
            className="w-9 h-9 rounded-full border border-[#f0e2d4]/20 flex items-center justify-center hover:border-[#c9926a] hover:text-[#c9926a] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4" data-lenis-prevent>
          {tickets.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <Ticket className="w-10 h-10 text-[#c9926a]/60 mx-auto" />
              <p className="font-serif-editorial text-xl text-[#f0e2d4]">
                لا توجد تذاكر محجوزة حتى الآن
              </p>
              <p className="text-xs text-[#f0e2d4]/60 leading-relaxed">
                اختر وجهتك المفضلة من السفاري أو الأماكن التاريخية أو الملاهي وستظهر جميع تذاكرك
                الإلكترونية هنا فوراً.
              </p>
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.bookingCode}
                className="p-4 rounded-xl bg-[#1c120a] border border-[#f0e2d4]/12 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#c9926a] font-bold tabular-nums">{t.bookingCode}</span>
                  <span className="text-emerald-400 font-semibold">حجز مؤكد</span>
                </div>

                <div>
                  <h4 className="font-serif-editorial text-lg font-bold text-[#f0e2d4]">
                    {t.destinationTitle}
                  </h4>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#f0e2d4]/65">
                    <Calendar className="w-3.5 h-3.5 text-[#c9926a]" />
                    <span className="tabular-nums">
                      {t.date} · {t.timeSlot}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#f0e2d4]/10">
                  <div className="text-sm font-extrabold text-[#f0e2d4] tabular-nums">
                    {formatEGP(t.totalPrice)}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewTicket(t)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c9926a] text-[#120c07] text-xs font-extrabold hover:bg-[#f0e2d4] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>عرض التذكرة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelTicket(t.bookingCode)}
                      aria-label={`إلغاء الحجز ${t.bookingCode}`}
                      className="p-1.5 rounded-lg border border-[#f0e2d4]/15 text-[#f0e2d4]/60 hover:text-rose-400 hover:border-rose-400/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
