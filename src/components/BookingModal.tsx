import React, { useMemo, useState } from 'react';
import {
  X,
  Calendar,
  Clock,
  Users,
  Plus,
  Minus,
  Check,
  Printer,
  Copy,
  CreditCard,
  Wallet,
  Building2,
  MapPin,
  Tag,
} from 'lucide-react';
import {
  BOOKING_ADDONS,
  PROMO_CODES,
  TICKET_TIERS,
  formatEGP,
  type BookedTicket,
  type Destination,
  type TicketTier,
} from '../data/destinations';

interface BookingModalProps {
  destination: Destination | null;
  existingTicket?: BookedTicket | null;
  onClose: () => void;
  onBookingConfirmed: (ticket: BookedTicket) => void;
}

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

function generateBookingCode(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `SFR-${new Date().getFullYear()}-${num}`;
}

// Deterministic crisp SVG QR-like matrix derived from booking code
const TicketQrSvg: React.FC<{ code: string }> = ({ code }) => {
  const size = 11;
  let hash = 2166136261;
  for (let i = 0; i < code.length; i++) {
    hash ^= code.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cells: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      if (isCorner) {
        const edge =
          r === 0 ||
          r === 2 ||
          r === size - 1 ||
          r === size - 3 ||
          c === 0 ||
          c === 2 ||
          c === size - 1 ||
          c === size - 3;
        row.push(edge || (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1));
      } else {
        hash = (Math.imul(hash ^ (r * 31 + c * 17), 1664525) + 1013904223) >>> 0;
        row.push((hash & 3) !== 0);
      }
    }
    cells.push(row);
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-24 h-24 bg-[#f0e2d4] p-2 rounded-lg shrink-0"
      aria-label={`رمز التحقق للتذكرة ${code}`}
    >
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={0.92} height={0.92} fill="#120c07" /> : null
        )
      )}
    </svg>
  );
};

export const BookingModal: React.FC<BookingModalProps> = ({
  destination,
  existingTicket,
  onClose,
  onBookingConfirmed,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(existingTicket ? 3 : 1);
  const [date, setDate] = useState<string>(getTomorrowIso());
  const [timeSlot, setTimeSlot] = useState<string>(destination?.timeSlots[0] ?? '');
  const [tierId, setTierId] = useState<TicketTier['id']>('standard');
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [promoInput, setPromoInput] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoMessage, setPromoMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Step 2 traveler form
  const [guestName, setGuestName] = useState<string>('');
  const [guestPhone, setGuestPhone] = useState<string>('');
  const [guestEmail, setGuestEmail] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('بطاقة بنكية (Visa / Mastercard)');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Step 3 confirmed ticket
  const [confirmedTicket, setConfirmedTicket] = useState<BookedTicket | null>(
    existingTicket ?? null
  );
  const [copied, setCopied] = useState<boolean>(false);

  const selectedTier = useMemo(
    () => TICKET_TIERS.find((t) => t.id === tierId) ?? TICKET_TIERS[0],
    [tierId]
  );

  const pricing = useMemo(() => {
    if (!destination) {
      return { ticketsSub: 0, addonsSub: 0, discount: 0, total: 0 };
    }
    const adultUnit = destination.basePrice * selectedTier.multiplier;
    const childUnit = adultUnit * 0.6; // 40% child discount
    const ticketsSub = adults * adultUnit + children * childUnit;
    const guestCount = adults + children;
    const addonsSub = selectedAddons.reduce((sum, id) => {
      const opt = BOOKING_ADDONS.find((a) => a.id === id);
      if (!opt) return sum;
      return sum + (id === 'guide' ? opt.price : opt.price * guestCount);
    }, 0);
    const subtotal = ticketsSub + addonsSub;
    const promo = appliedPromo ? PROMO_CODES[appliedPromo] : null;
    const discount = promo ? subtotal * (promo.percent / 100) : 0;
    return {
      ticketsSub,
      addonsSub,
      discount,
      total: Math.max(0, subtotal - discount),
    };
  }, [destination, selectedTier, adults, children, selectedAddons, appliedPromo]);

  if (!destination && !confirmedTicket) return null;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoMessage({ ok: false, text: 'أدخل كود الخصم مثل SAFARI15' });
      return;
    }
    const found = PROMO_CODES[code];
    if (found) {
      setAppliedPromo(code);
      setPromoMessage({ ok: true, text: `تم تفعيل ${found.label}` });
    } else {
      setAppliedPromo(null);
      setPromoMessage({ ok: false, text: 'كود الخصم غير صحيح — جرّب SAFARI15' });
    }
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (guestName.trim().length < 3) {
      errs.guestName = 'يرجى إدخال الاسم الكامل بشكل صحيح';
    }
    const cleanPhone = guestPhone.replace(/\s+/g, '');
    if (!/^(\+?20)?0?1[0125]\d{8}$/.test(cleanPhone) && cleanPhone.length < 10) {
      errs.guestPhone = 'يرجى إدخال رقم هاتف مصري صحيح (مثال: 01012345678)';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) {
      errs.guestEmail = 'يرجى إدخال بريد إلكتروني صحيح لإرسال التذكرة';
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    if (!destination) return;
    setFormErrors({});
    const newTicket: BookedTicket = {
      bookingCode: generateBookingCode(),
      destinationId: destination.id,
      destinationTitle: destination.title,
      categoryLabel: destination.categoryLabel,
      governorate: destination.governorate,
      image: destination.image,
      date,
      timeSlot: timeSlot || destination.timeSlots[0],
      tierName: selectedTier.name,
      adults,
      children,
      addons: selectedAddons
        .map((id) => BOOKING_ADDONS.find((a) => a.id === id)?.name)
        .filter((x): x is string => Boolean(x)),
      guestName: guestName.trim(),
      guestPhone: cleanPhone,
      guestEmail: guestEmail.trim(),
      paymentMethod,
      totalPrice: Math.round(pricing.total),
      discountApplied: Math.round(pricing.discount),
      createdAt: new Date().toISOString(),
    };
    setConfirmedTicket(newTicket);
    onBookingConfirmed(newTicket);
    setStep(3);
  };

  const handleCopyCode = () => {
    if (!confirmedTicket) return;
    navigator.clipboard?.writeText(confirmedTicket.bookingCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-label="حجز تذكرة رحلة"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl my-auto rounded-2xl bg-[#18100a] border border-[#f0e2d4]/15 text-[#f0e2d4] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-[#120c07] border-b border-[#f0e2d4]/12 shrink-0">
          <div>
            <div className="text-xs text-[#c9926a] font-bold">
              {step === 1 && 'الخطوة 1 من 2 · تخصيص التذكرة'}
              {step === 2 && 'الخطوة 2 من 2 · بيانات المسافر والدفع'}
              {step === 3 && 'تأكيد الحجز · التذكرة الإلكترونية'}
            </div>
            <h3 className="font-serif-editorial text-2xl font-bold text-[#f0e2d4] leading-tight mt-0.5">
              {confirmedTicket?.destinationTitle ?? destination?.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الحجز"
            className="w-10 h-10 rounded-full border border-[#f0e2d4]/20 flex items-center justify-center text-[#f0e2d4] hover:border-[#c9926a] hover:text-[#c9926a] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6" data-lenis-prevent>
          {/* STEP 1: Ticket Configuration */}
          {step === 1 && destination && (
            <>
              {/* Date & Time Slot */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-[#f0e2d4]/80 mb-2">
                    <Calendar className="w-4 h-4 text-[#c9926a]" />
                    <span>تاريخ الزيارة</span>
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#120c07] border border-[#f0e2d4]/20 text-sm text-[#f0e2d4] focus:outline-none focus:border-[#c9926a]"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-[#f0e2d4]/80 mb-2">
                    <Clock className="w-4 h-4 text-[#c9926a]" />
                    <span>موعد الدخول / الانطلاق</span>
                  </label>
                  <select
                    value={timeSlot || destination.timeSlots[0]}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg bg-[#120c07] border border-[#f0e2d4]/20 text-sm text-[#f0e2d4] focus:outline-none focus:border-[#c9926a]"
                  >
                    {destination.timeSlots.map((slot) => (
                      <option key={slot} value={slot} className="bg-[#120c07]">
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Ticket Tier Selector */}
              <div>
                <div className="text-xs font-bold text-[#f0e2d4]/80 mb-2.5">اختر فئة التذكرة</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {TICKET_TIERS.map((tier) => {
                    const active = tierId === tier.id;
                    const unitPrice = destination.basePrice * tier.multiplier;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setTierId(tier.id)}
                        className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#29190c] border-[#c9926a]'
                            : 'bg-[#120c07] border-[#f0e2d4]/12 hover:border-[#f0e2d4]/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[#f0e2d4]">{tier.name}</span>
                          {active && <Check className="w-4 h-4 text-[#c9926a] shrink-0" />}
                        </div>
                        <div className="mt-1 text-base font-extrabold text-[#c9926a] tabular-nums">
                          {formatEGP(unitPrice)}
                          <span className="text-[11px] font-normal text-[#f0e2d4]/55"> / فرد</span>
                        </div>
                        <p className="mt-2 text-xs text-[#f0e2d4]/65 leading-relaxed">
                          {tier.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Guest Counters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-[#120c07] border border-[#f0e2d4]/12">
                  <div>
                    <div className="font-bold text-sm text-[#f0e2d4] flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#c9926a]" />
                      <span>البالغون (12+ سنة)</span>
                    </div>
                    <div className="text-xs text-[#f0e2d4]/55 tabular-nums mt-0.5">
                      {formatEGP(destination.basePrice * selectedTier.multiplier)} للفرد
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setAdults((n) => Math.max(1, n - 1))}
                      aria-label="تقليل عدد البالغين"
                      className="w-9 h-9 rounded-lg border border-[#f0e2d4]/20 flex items-center justify-center hover:border-[#c9926a] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center font-bold tabular-nums">{adults}</span>
                    <button
                      type="button"
                      onClick={() => setAdults((n) => Math.min(15, n + 1))}
                      aria-label="زيادة عدد البالغين"
                      className="w-9 h-9 rounded-lg border border-[#f0e2d4]/20 flex items-center justify-center hover:border-[#c9926a] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-[#120c07] border border-[#f0e2d4]/12">
                  <div>
                    <div className="font-bold text-sm text-[#f0e2d4]">الأطفال (4 – 11 سنة)</div>
                    <div className="text-xs text-[#c9926a] tabular-nums mt-0.5">
                      خصم 40% · {formatEGP(destination.basePrice * selectedTier.multiplier * 0.6)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setChildren((n) => Math.max(0, n - 1))}
                      aria-label="تقليل عدد الأطفال"
                      className="w-9 h-9 rounded-lg border border-[#f0e2d4]/20 flex items-center justify-center hover:border-[#c9926a] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center font-bold tabular-nums">{children}</span>
                    <button
                      type="button"
                      onClick={() => setChildren((n) => Math.min(12, n + 1))}
                      aria-label="زيادة عدد الأطفال"
                      className="w-9 h-9 rounded-lg border border-[#f0e2d4]/20 flex items-center justify-center hover:border-[#c9926a] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Add-ons */}
              <div>
                <div className="text-xs font-bold text-[#f0e2d4]/80 mb-2.5">
                  خدمات إضافية اختيارية
                </div>
                <div className="space-y-2.5">
                  {BOOKING_ADDONS.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex items-center justify-between gap-4 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#29190c]/80 border-[#c9926a]'
                            : 'bg-[#120c07] border-[#f0e2d4]/12 hover:border-[#f0e2d4]/25'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(addon.id)}
                            className="w-4 h-4 accent-[#c9926a]"
                          />
                          <span className="text-sm text-[#f0e2d4]">{addon.name}</span>
                        </div>
                        <span className="text-xs font-bold text-[#c9926a] tabular-nums whitespace-nowrap">
                          + {formatEGP(addon.price)}
                          {addon.id === 'guide' ? ' / رحلة' : ' / فرد'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Promo Code */}
              <div className="p-4 rounded-xl bg-[#120c07] border border-[#f0e2d4]/12">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-[#c9926a] absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="هل لديك كود خصم؟ جرّب SAFARI15"
                      className="w-full h-10 pr-9 pl-3 rounded-lg bg-[#18100a] border border-[#f0e2d4]/15 text-sm text-[#f0e2d4] placeholder:text-[#f0e2d4]/40 focus:outline-none focus:border-[#c9926a]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="h-10 px-5 rounded-lg border border-[#c9926a] text-[#c9926a] hover:bg-[#c9926a] hover:text-[#120c07] text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    تطبيق الكود
                  </button>
                </div>
                {promoMessage && (
                  <p
                    className={`mt-2 text-xs font-medium ${
                      promoMessage.ok ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {promoMessage.text}
                  </p>
                )}
              </div>
            </>
          )}

          {/* STEP 2: Traveler Info & Payment */}
          {step === 2 && destination && (
            <form id="booking-traveler-form" onSubmit={handleConfirmBooking} className="space-y-5">
              <div className="p-4 rounded-xl bg-[#120c07] border border-[#f0e2d4]/12 flex flex-wrap items-center justify-between gap-3 text-xs text-[#f0e2d4]/80">
                <span>
                  {date} · {timeSlot || destination.timeSlots[0]}
                </span>
                <span className="tabular-nums">
                  {selectedTier.name} · {adults} بالغ
                  {children > 0 ? ` و ${children} طفل` : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#f0e2d4]/80 mb-1.5">
                    الاسم الكامل (كما سيظهر على التذكرة)
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="مثال: أحمد محمود عبد الرحمن"
                    className="w-full h-11 px-3.5 rounded-lg bg-[#120c07] border border-[#f0e2d4]/20 text-sm text-[#f0e2d4] focus:outline-none focus:border-[#c9926a]"
                  />
                  {formErrors.guestName && (
                    <p className="mt-1 text-xs text-rose-400">{formErrors.guestName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#f0e2d4]/80 mb-1.5">
                    رقم الهاتف (واتساب / SMS)
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="010 1234 5678"
                    className="w-full h-11 px-3.5 rounded-lg bg-[#120c07] border border-[#f0e2d4]/20 text-sm text-[#f0e2d4] text-right focus:outline-none focus:border-[#c9926a]"
                  />
                  {formErrors.guestPhone && (
                    <p className="mt-1 text-xs text-rose-400">{formErrors.guestPhone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#f0e2d4]/80 mb-1.5">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-11 px-3.5 rounded-lg bg-[#120c07] border border-[#f0e2d4]/20 text-sm text-[#f0e2d4] text-right focus:outline-none focus:border-[#c9926a]"
                  />
                  {formErrors.guestEmail && (
                    <p className="mt-1 text-xs text-rose-400">{formErrors.guestEmail}</p>
                  )}
                </div>
              </div>

              {/* Payment Methods */}
              <div>
                <div className="text-xs font-bold text-[#f0e2d4]/80 mb-2.5">طريقة الدفع المفضلة</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      label: 'بطاقة بنكية (Visa / Mastercard)',
                      short: 'بطاقة بنكية',
                      icon: CreditCard,
                    },
                    {
                      label: 'فوري / فودافون كاش',
                      short: 'فوري / محفظة إلكترونية',
                      icon: Wallet,
                    },
                    {
                      label: 'الدفع عند البوابة',
                      short: 'الدفع عند الوصول',
                      icon: Building2,
                    },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    const active = paymentMethod === pm.label;
                    return (
                      <button
                        key={pm.label}
                        type="button"
                        onClick={() => setPaymentMethod(pm.label)}
                        className={`p-3.5 rounded-xl border text-right flex items-center gap-2.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#29190c] border-[#c9926a] text-[#f0e2d4]'
                            : 'bg-[#120c07] border-[#f0e2d4]/12 text-[#f0e2d4]/70 hover:border-[#f0e2d4]/30'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#c9926a] shrink-0" />
                        <span className="text-xs font-bold">{pm.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          )}

          {/* STEP 3: Printable Electronic Ticket Pass */}
          {step === 3 && confirmedTicket && (
            <div id="printable-eticket" className="space-y-5">
              <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-500/30 flex items-center gap-3 text-emerald-200 text-sm">
                <Check className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  تم تأكيد حجزك بنجاح! احتفظ برقم التذكرة أو اطبعها لتقديمها مباشرة عند بوابة الدخول.
                </span>
              </div>

              {/* Luxury Boarding-Pass Ticket Card */}
              <div className="rounded-2xl overflow-hidden border border-[#c9926a]/40 bg-[#120c07]">
                <div className="px-6 py-4 bg-[#29190c] flex flex-wrap items-center justify-between gap-3 border-b border-[#c9926a]/25">
                  <div className="flex items-center gap-3">
                    <span className="font-wide-brand text-xl font-extrabold text-[#f0e2d4]">
                      سفاري
                    </span>
                    <span className="text-xs text-[#f0e2d4]/60">· تذكرة سفر ودخول إلكترونية</span>
                  </div>
                  <div className="text-xs font-bold text-[#c9926a] tabular-nums tracking-wider">
                    {confirmedTicket.bookingCode}
                  </div>
                </div>

                <div className="p-6 flex flex-col sm:flex-row items-start justify-between gap-6">
                  <div className="space-y-4 flex-1">
                    <div>
                      <div className="text-xs text-[#c9926a] font-semibold">
                        {confirmedTicket.categoryLabel} · {confirmedTicket.governorate}
                      </div>
                      <h4 className="font-serif-editorial text-2xl font-bold text-[#f0e2d4] mt-1">
                        {confirmedTicket.destinationTitle}
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs pt-2 border-t border-[#f0e2d4]/10">
                      <div>
                        <div className="text-[#f0e2d4]/50">اسم المسافر</div>
                        <div className="font-bold text-[#f0e2d4] mt-0.5">
                          {confirmedTicket.guestName}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#f0e2d4]/50">تاريخ وموعد الرحلة</div>
                        <div className="font-bold text-[#f0e2d4] mt-0.5 tabular-nums">
                          {confirmedTicket.date} · {confirmedTicket.timeSlot}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#f0e2d4]/50">فئة التذكرة والعدد</div>
                        <div className="font-bold text-[#f0e2d4] mt-0.5 tabular-nums">
                          {confirmedTicket.tierName} ({confirmedTicket.adults} بالغ
                          {confirmedTicket.children > 0 ? `، ${confirmedTicket.children} طفل` : ''})
                        </div>
                      </div>
                      <div>
                        <div className="text-[#f0e2d4]/50">الإجمالي ({confirmedTicket.paymentMethod})</div>
                        <div className="font-extrabold text-[#c9926a] text-sm mt-0.5 tabular-nums">
                          {formatEGP(confirmedTicket.totalPrice)}
                        </div>
                      </div>
                    </div>

                    {confirmedTicket.addons.length > 0 && (
                      <div className="text-xs text-[#f0e2d4]/70 pt-2 border-t border-[#f0e2d4]/10">
                        <span className="text-[#f0e2d4]/50">الإضافات المشمولة: </span>
                        {confirmedTicket.addons.join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-center gap-2 shrink-0 self-center sm:self-start">
                    <TicketQrSvg code={confirmedTicket.bookingCode} />
                    <span className="text-[11px] text-[#f0e2d4]/55 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#c9926a]" />
                      امسح عند البوابة
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#f0e2d4]/20 text-sm font-bold text-[#f0e2d4] hover:border-[#c9926a] transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'تم نسخ الرقم' : 'نسخ رقم الحجز'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#c9926a] hover:bg-[#f0e2d4] text-[#120c07] text-sm font-extrabold transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة / حفظ التذكرة</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Price Summary & Action Footer (Steps 1 & 2) */}
        {step !== 3 && (
          <div className="px-6 py-4 bg-[#120c07] border-t border-[#f0e2d4]/12 flex flex-wrap items-center justify-between gap-4 shrink-0">
            <div>
              <div className="text-xs text-[#f0e2d4]/55">
                الإجمالي المستحق
                {pricing.discount > 0 && (
                  <span className="text-emerald-400 mr-2 tabular-nums">
                    (وفّرت {formatEGP(pricing.discount)})
                  </span>
                )}
              </div>
              <div className="text-2xl font-extrabold text-[#f0e2d4] tabular-nums">
                {formatEGP(pricing.total)}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-lg border border-[#f0e2d4]/20 text-sm font-bold text-[#f0e2d4] hover:border-[#f0e2d4]/50 transition-colors cursor-pointer"
                >
                  رجوع
                </button>
              )}

              {step === 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3 rounded-lg bg-[#c9926a] hover:bg-[#f0e2d4] text-[#120c07] text-sm font-extrabold transition-colors cursor-pointer"
                >
                  المتابعة لبيانات المسافر
                </button>
              ) : (
                <button
                  type="submit"
                  form="booking-traveler-form"
                  className="px-6 py-3 rounded-lg bg-[#c9926a] hover:bg-[#f0e2d4] text-[#120c07] text-sm font-extrabold transition-colors cursor-pointer"
                >
                  تأكيد وإصدار التذكرة الفورية
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
