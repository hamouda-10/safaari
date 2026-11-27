import { ASSETS } from '../lib/slatEngine';

export type CategoryId = 'all' | 'safari' | 'historical' | 'parks';

export interface TicketTier {
  id: 'standard' | 'vip' | 'family';
  name: string;
  description: string;
  multiplier: number; // applied to base price (family = fixed 3.2x for up to 4 guests)
  perks: string[];
}

export interface AddonOption {
  id: string;
  name: string;
  price: number;
}

export interface Destination {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  governorate: string;
  duration: string;
  hours: string;
  basePrice: number; // EGP per adult
  rating: number;
  reviewsCount: number;
  image: string;
  description: string;
  highlights: string[];
  timeSlots: string[];
  featured?: boolean;
}

export interface BookedTicket {
  bookingCode: string;
  destinationId: string;
  destinationTitle: string;
  categoryLabel: string;
  governorate: string;
  image: string;
  date: string;
  timeSlot: string;
  tierName: string;
  adults: number;
  children: number;
  addons: string[];
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  paymentMethod: string;
  totalPrice: number;
  discountApplied: number;
  createdAt: string;
}

export const TICKET_TIERS: TicketTier[] = [
  {
    id: 'standard',
    name: 'تذكرة عادية',
    description: 'دخول كامل إلى جميع المناطق الأساسية والأنشطة اليومية',
    multiplier: 1,
    perks: ['تذكرة إلكترونية فورية', 'دخول البوابات الرئيسية', 'إلغاء مجاني قبل 24 ساعة'],
  },
  {
    id: 'vip',
    name: 'تذكرة VIP مسار سريع',
    description: 'دخول بدون انتظار مع ضيافة خاصة وأولوية في الأنشطة',
    multiplier: 1.65,
    perks: ['مسار دخول سريع بدون طوابير', 'ضيافة ومشروبات ترحيبية', 'مقاعد وجولات ذات أولوية'],
  },
  {
    id: 'family',
    name: 'باقة عائلية شاملة',
    description: 'أفضل قيمة للعائلات والمجموعات الصغيرة مع خصم مدمج',
    multiplier: 0.85,
    perks: ['خصم 15% على كل تذكرة', 'تصوير فوتوغرافي تذكاري مجاني', 'مرافق عائلي مخصص عند الوصول'],
  },
];

export const BOOKING_ADDONS: AddonOption[] = [
  { id: 'transfer', name: 'انتقالات مكيفة ذهاب وعودة من الفندق أو نقطة التجمع', price: 250 },
  { id: 'guide', name: 'مرشد سياحي ومرافق خبير باللغة العربية', price: 350 },
  { id: 'lunch', name: 'وجبة غداء مصرية فاخرة ومشروبات تقليدية', price: 220 },
];

export const PROMO_CODES: Record<string, { percent: number; label: string }> = {
  SAFARI15: { percent: 15, label: 'خصم سفاري الترحيبي 15%' },
  EGYPT10: { percent: 10, label: 'خصم اكتشف مصر 10%' },
};

export const GOVERNORATES = [
  'كل المحافظات',
  'الجيزة والقاهرة',
  'الأقصر وأسوان',
  'مطروح والواحات',
  'البحر الأحمر وسيناء',
];

export const DESTINATIONS: Destination[] = [
  {
    id: 'siwa-safari',
    title: 'سفاري واحة سيوة وبحر الرمال الأعظم',
    subtitle: 'سيارات دفع رباعي · عيون كليوباترا · عشاء بدوي تحت النجوم',
    category: 'safari',
    categoryLabel: 'السفاري والصحراء',
    governorate: 'مطروح والواحات',
    duration: 'يوم كامل (8 ساعات)',
    hours: '08:00 ص – 09:00 م',
    basePrice: 1450,
    rating: 4.9,
    reviewsCount: 418,
    image: '/src/assets/images/egypt_siwa_safari_1795796224197.jpg',
    description:
      'انطلق في رحلة سفاري استثنائية عبر الكثبان الذهبية لبحر الرمال الأعظم بسيارات 4×4 مجهزة، مع التزلج على الرمال، السباحة في البحيرات المالحة الصافية، وسهرة نار بدوية أصيلة في قلب واحة سيوة.',
    highlights: [
      'جولة دفع رباعي فوق أعلى الكثبان الرملية في سيوة',
      'التزلج على الرمال (Sandboarding) وزيارة البحيرات المالحة',
      'حفل شاي بدوي على الحطب وعشاء سيوى تقليدي وقت الغروب',
    ],
    timeSlots: ['09:00 ص — انطلاق صباحي', '02:00 م — جولة الغروب والنجوم'],
    featured: true,
  },
  {
    id: 'white-desert',
    title: 'مغامرة الصحراء البيضاء والسوداء',
    subtitle: 'الواحات البحرية والفرافرة · التشكيلات الطباشيرية · مخيم صحراوي',
    category: 'safari',
    categoryLabel: 'السفاري والصحراء',
    governorate: 'مطروح والواحات',
    duration: 'يومان / ليلة تخييم',
    hours: '07:00 ص – 05:00 م',
    basePrice: 1850,
    rating: 4.9,
    reviewsCount: 312,
    image: '/src/assets/images/egypt_white_desert_1795796226429.jpg',
    description:
      'استكشف واحدة من أندر المحميات الطبيعية في العالم بين الصخور الطباشيرية البيضاء المنحوتة بالرياح وجبل الكريستال، مع إقامة في مخيم بدوي مجهز ورصد سماء الصحراء الصافية.',
    highlights: [
      'زيارة الصحراء السوداء وجبل الكريستال ووادي العقبات',
      'مخيم مجهز بالكامل مع عشاء مشوي على الفحم وموسيقى بدوية',
      'جلسة رصد النجوم في أنقى سماء صحراوية بمصر',
    ],
    timeSlots: ['07:30 ص — رحلة المخيم الشاملة', '01:00 م — جولة الغروب والصحراء البيضاء'],
    featured: true,
  },
  {
    id: 'sinai-safari',
    title: 'سفاري صحراء سيناء وجبال شرم الشيخ',
    subtitle: 'بيتش باجي · وادي الألوان · خيمة بدوية وشاي بالمرمرية',
    category: 'safari',
    categoryLabel: 'السفاري والصحراء',
    governorate: 'البحر الأحمر وسيناء',
    duration: '5 ساعات',
    hours: '06:00 ص – 08:00 م',
    basePrice: 750,
    rating: 4.8,
    reviewsCount: 526,
    image: ASSETS.plate1400,
    description:
      'عيش أجواء المغامرة بين جبال جنوب سيناء المهيبة بقيادة البيتش باجي والسيارات الصحراوية حتى الخيام البدوية للاستمتاع بصدى الجبال، الخبز البدوي الطازج، ومنظر الغروب الساحر.',
    highlights: [
      'قيادة بيتش باجي فردي أو زوجي عبر مسارات الجبال الرملية',
      'وقفة تصوير في وادي صدى الصوت بين الجبال الحمراء',
      'ضيافة بدوية أصيلة مع عروض تراثية ومشروبات ساخنة',
    ],
    timeSlots: ['06:00 ص — سفاري الشروق', '03:30 م — سفاري الغروب والسهرة'],
  },
  {
    id: 'giza-pyramids',
    title: 'أهرامات الجيزة وأبو الهول والمتحف الكبير',
    subtitle: 'عجائب الدنيا السبع · دخول سريع · جولة هضبة الأهرامات',
    category: 'historical',
    categoryLabel: 'الأماكن التاريخية',
    governorate: 'الجيزة والقاهرة',
    duration: '6 ساعات',
    hours: '08:00 ص – 05:00 م',
    basePrice: 450,
    rating: 5.0,
    reviewsCount: 1290,
    image: '/src/assets/images/egypt_pyramids_giza_1795796223136.jpg',
    description:
      'تذكرة متكاملة لزيارة أهرامات خوفو وخفرع ومنقرع وتمثال أبو الهول العظيم مع مسار دخول منظم وجولة في البهو العظيم والدرج المعلق بالمتحف المصري الكبير.',
    highlights: [
      'دخول هضبة الأهرامات ومنطقة البانوراما وتمثال أبو الهول',
      'زيارة قاعات العرض الرئيسية بالمتحف المصري الكبير',
      'تذكرة رقمية معتمدة تتيح الدخول الفوري دون انتظار',
    ],
    timeSlots: ['08:30 ص — جولة الصباح الباكر', '12:30 م — جولة الظهيرة', '03:00 م — جولة الساعة الذهبية'],
    featured: true,
  },
  {
    id: 'luxor-karnak',
    title: 'معبد الكرنك ووادي الملوك بالأقصر',
    subtitle: 'أكبر متحف مفتوح في العالم · البر الشرقي والغربي · فلوكة نيلية',
    category: 'historical',
    categoryLabel: 'الأماكن التاريخية',
    governorate: 'الأقصر وأسوان',
    duration: 'يوم كامل (9 ساعات)',
    hours: '07:00 ص – 05:30 م',
    basePrice: 680,
    rating: 4.9,
    reviewsCount: 784,
    image: '/src/assets/images/egypt_luxor_karnak_1795796224077.jpg',
    description:
      'سافر عبر أربعة آلاف عام من التاريخ بين أعمدة صالة الأساطين الكبرى في معبد الكرنك، ومقابر الفراعنة المنحوتة في صخور وادي الملوك، ومعبد الملكة حتشبسوت المهيب.',
    highlights: [
      'تذكرة شاملة لمعبد الكرنك وطريق الكباش ومعبد الأقصر',
      'دخول 3 مقابر ملكية رئيسية في وادي الملوك بالبر الغربي',
      'إبحار هادئ بمركب شراعي (فلوكة) في نيل الأقصر وقت الغروب',
    ],
    timeSlots: ['07:30 ص — جولة البر الشرقي والغربي', '01:30 م — الكرنك وعرض الصوت والضوء'],
    featured: true,
  },
  {
    id: 'aswan-abusimbel',
    title: 'معبد أبو سمبل وجزيرة فيلة والنوبة',
    subtitle: 'معابد رمسيس الثاني · قارب نوبي · القرية النوبية الملونة',
    category: 'historical',
    categoryLabel: 'الأماكن التاريخية',
    governorate: 'الأقصر وأسوان',
    duration: 'يوم كامل (8 ساعات)',
    hours: '07:00 ص – 06:00 م',
    basePrice: 890,
    rating: 4.9,
    reviewsCount: 465,
    image: '/src/assets/images/egypt_luxor_karnak_1795796224077.jpg',
    description:
      'اكتشف عظمة معبدي رمسيس الثاني ونفرتاري المنحوتين في الجبل على ضفاف بحيرة ناصر، تليها رحلة نيلية إلى معبد إيزيس بجزيرة فيلة وضيافة دافئة في القرية النوبية.',
    highlights: [
      'دخول معبدي أبو سمبل الكبير والصغير مع شرح أثري متكامل',
      'رحلة بالقارب النوبي إلى جزيرة فيلة ووسط جزر النيل الصخرية',
      'زيارة بيت نوبي تقليدي وتجربة المشروبات النوبية التراثية',
    ],
    timeSlots: ['07:00 ص — رحلة أبو سمبل الصباحية', '10:30 ص — جزيرة فيلة والقرية النوبية'],
  },
  {
    id: 'dream-park',
    title: 'دريم بارك — مدينة الملاهي الكبرى',
    subtitle: '6 أكتوبر · أكثر من 35 لعبة عالمية · مناطق أطفال وعائلات',
    category: 'parks',
    categoryLabel: 'الملاهي والترفيه',
    governorate: 'الجيزة والقاهرة',
    duration: 'يوم ترفيهي مفتوح',
    hours: '10:00 ص – 08:00 م',
    basePrice: 380,
    rating: 4.7,
    reviewsCount: 1640,
    image: '/src/assets/images/egypt_theme_park_cairo_1795796228657.jpg',
    description:
      'أكبر مدينة ملاهي في الشرق الأوسط بأكثر من 35 لعبة تشويقية وعائلية من قطار الموت والتورنادو إلى ألعاب الأطفال الآمنة والعروض الحية طوال اليوم.',
    highlights: [
      'استخدام غير محدود لجميع الألعاب المجانية داخل المدينة',
      'مناطق مخصصة للأطفال والعائلات مع مساحات خضراء واسعة',
      'إمكانية الترقية لتذكرة VIP للمسار السريع بدون طوابير',
    ],
    timeSlots: ['10:00 ص — تذكرة اليوم الكامل', '02:00 م — تذكرة المساء والأضواء'],
    featured: true,
  },
  {
    id: 'zed-park',
    title: 'زيد بارك — الشيخ زايد',
    subtitle: 'العجلة الدوارة الكبرى · عروض ليلية حية · حدائق ومنطقة مطاعم',
    category: 'parks',
    categoryLabel: 'الملاهي والترفيه',
    governorate: 'الجيزة والقاهرة',
    duration: 'مساء ترفيهي (6 ساعات)',
    hours: '02:00 م – 11:30 م',
    basePrice: 320,
    rating: 4.8,
    reviewsCount: 980,
    image: '/src/assets/images/egypt_theme_park_cairo_1795796228657.jpg',
    description:
      'وجهة الترفيه العصرية الأبرز في قلب الشيخ زايد؛ استمتع بركوب العجلة الدوارة البانورامية، ألعاب الكرنفال المضيئة، ساحة التزلج، والمطاعم المفتوحة وسط أجواء احتفالية ساحرة.',
    highlights: [
      'دخول الحديقة وتذكرة ركوب العجلة الدوارة البانورامية (65 متراً)',
      'بطاقة ألعاب كرنفالية وعروض مسرحية وموسيقية حية',
      'أجواء عائلية راقية وممرات مشاة مضيئة بالكامل',
    ],
    timeSlots: ['03:00 م — دخول العصر والغروب', '06:30 م — سهرة الأضواء والكرنفال'],
  },
  {
    id: 'makadi-water-world',
    title: 'مكادي ووتر وورلد وأكوا بارك الغردقة',
    subtitle: 'البحر الأحمر · 50 منزلقاً مائياً · بحيرات أمواج وشامل الغداء',
    category: 'parks',
    categoryLabel: 'الملاهي والترفيه',
    governorate: 'البحر الأحمر وسيناء',
    duration: 'يوم كامل (8 ساعات)',
    hours: '09:30 ص – 05:30 م',
    basePrice: 950,
    rating: 4.9,
    reviewsCount: 842,
    image: '/src/assets/images/egypt_aqua_park_hurghada_1795796227052.jpg',
    description:
      'أكبر مدينة ألعاب مائية في مصر على ساحل البحر الأحمر؛ تضم 50 منزلقاً مائياً للكبار والأطفال، حمامات أمواج صناعية، نهر كسول، وكابينات استرخاء فاخرة مع بوفيه مفتوح.',
    highlights: [
      '50 منزلقاً مائياً عالمياً ومناطق ألعاب آمنة للأطفال',
      'يشمل بوفيه غداء ومشروبات باردة وساخنة طوال اليوم',
      'مظلات وكراسي استرخاء مجانية مع إشراف إنقاذ دولي كامل',
    ],
    timeSlots: ['09:30 ص — يوم مائي شامل', '12:00 م — تذكرة منتصف اليوم'],
    featured: true,
  },
];

export function formatEGP(amount: number): string {
  return `${Math.round(amount).toLocaleString('ar-EG')} ج.م`;
}
