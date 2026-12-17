    (() => {
      'use strict';

      /* ----------------------------------------------------------------------
         1. CONSTANTS & STORAGE KEY
         ---------------------------------------------------------------------- */
      const STORAGE_KEY = 'pervenche_hotel_storefront_v3';

      const STORE_CATEGORIES = [
        { id: 'All', code: '00' },
        { id: 'Fresh & Bakery', code: '01' },
        { id: 'Dairy & Cold Brew', code: '02' },
        { id: 'Snacks & Treats', code: '03' },
        { id: 'Beverages', code: '04' },
        { id: 'Personal Care', code: '05' },
        { id: 'Travel & Tech', code: '06' }
      ];

      /* ----------------------------------------------------------------------
         2. DATE & FORMATTING HELPERS
         ---------------------------------------------------------------------- */
      function toISODate(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }

      function parseISODate(str) {
        const [y, m, d] = str.split('-').map(Number);
        return new Date(y, m - 1, d);
      }

      function addDays(dateStr, days) {
        const d = parseISODate(dateStr);
        d.setDate(d.getDate() + days);
        return toISODate(d);
      }

      function getMondayOfWeek(date) {
        const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const day = d.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        d.setDate(d.getDate() + diff);
        return toISODate(d);
      }

      function formatShortDate(dateStr) {
        return parseISODate(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      }

      function formatDayName(dateStr) {
        return parseISODate(dateStr).toLocaleDateString('en-IN', { weekday: 'short' });
      }

      function getDatesBetween(startStr, endStrExclusive) {
        const arr = [];
        let cur = startStr;
        let guard = 0;
        while (cur < endStrExclusive && guard < 90) {
          arr.push(cur);
          cur = addDays(cur, 1);
          guard++;
        }
        return arr;
      }

      function formatINR(amount) {
        return '₹' + Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 });
      }

      function roundMoney(amount) {
        return Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
      }

      function splitInclusiveGST(amount, gstRate) {
        const gross = roundMoney(amount);
        const taxable = roundMoney((gross * 100) / (100 + Number(gstRate || 0)));
        const tax = roundMoney(gross - taxable);
        return { gross, taxable, tax, cgst: roundMoney(tax / 2), sgst: roundMoney(tax / 2), gstRate: Number(gstRate || 0) };
      }

      function ensureGSTInvoice(booking) {
        if (!booking.gstInvoice) {
          booking.gstInvoice = {
            number: `GST-${booking.id.replace(/[^0-9]/g, '') || 'INV'}`,
            placeOfSupply: 'Karnataka (29)',
            gstin: '29PERVENCH0001Z5',
            date: toISODate(new Date())
          };
        }
        return booking.gstInvoice;
      }

      /* ----------------------------------------------------------------------
         3. INITIAL SEED DATA (6 ROOM TYPES, 9 ROOMS, 8 BOOKINGS, 14 PRODUCTS, 3 ORDERS)
         ---------------------------------------------------------------------- */
      function createSeedState() {
        const thisMonday = getMondayOfWeek(new Date());

        const roomTypes = [
          {
            id: 'rt-std-twin',
            name: 'Standard Twin',
            area: 240,
            maxGuests: 2,
            amenities: 'Twin Beds · Wi-Fi · Work Desk',
            basePrice: 2800,
            planShape: 'twin'
          },
          {
            id: 'rt-dlx-queen',
            name: 'Deluxe Queen',
            area: 320,
            maxGuests: 2,
            amenities: 'Queen Bed · City View · Espresso Bar',
            basePrice: 4200,
            planShape: 'queen'
          },
          {
            id: 'rt-exec-king',
            name: 'Executive King',
            area: 410,
            maxGuests: 3,
            amenities: 'King Bed · Lounge Corner · Rain Shower',
            basePrice: 5800,
            planShape: 'king'
          },
          {
            id: 'rt-studio-loft',
            name: 'Studio Loft',
            area: 480,
            maxGuests: 3,
            amenities: 'Mezzanine King · Kitchenette · Balcony',
            basePrice: 7200,
            planShape: 'loft'
          },
          {
            id: 'rt-heritage-suite',
            name: 'Heritage Suite',
            area: 650,
            maxGuests: 4,
            amenities: 'Master King + Sofa Bed · Soaking Tub · Butler Service',
            basePrice: 10500,
            planShape: 'suite'
          },
          {
            id: 'rt-penthouse',
            name: 'Penthouse Duplex',
            area: 920,
            maxGuests: 4,
            amenities: 'Private Terrace · Panoramic View · Dining Salon',
            basePrice: 15000,
            planShape: 'penthouse'
          }
        ];

        const rooms = [
          { id: 'rm-101', number: '101', floor: '1st', typeId: 'rt-std-twin' },
          { id: 'rm-102', number: '102', floor: '1st', typeId: 'rt-std-twin' },
          { id: 'rm-201', number: '201', floor: '2nd', typeId: 'rt-dlx-queen' },
          { id: 'rm-202', number: '202', floor: '2nd', typeId: 'rt-dlx-queen' },
          { id: 'rm-203', number: '203', floor: '2nd', typeId: 'rt-exec-king' },
          { id: 'rm-204', number: '204', floor: '2nd', typeId: 'rt-exec-king' },
          { id: 'rm-301', number: '301', floor: '3rd', typeId: 'rt-studio-loft' },
          { id: 'rm-302', number: '302', floor: '3rd', typeId: 'rt-heritage-suite' },
          { id: 'rm-401', number: '401', floor: '4th', typeId: 'rt-penthouse' }
        ];

        // Seed weekend custom date prices (Fri & Sat)
        const fri = addDays(thisMonday, 4);
        const sat = addDays(thisMonday, 5);
        const datePrices = {
          [`rm-201_${fri}`]: 4900,
          [`rm-201_${sat}`]: 4900,
          [`rm-302_${fri}`]: 12000,
          [`rm-302_${sat}`]: 12000,
          [`rm-401_${fri}`]: 17500,
          [`rm-401_${sat}`]: 17500
        };

        const bookings = [
          {
            id: 'BK-501',
            roomId: 'rm-101',
            guestName: 'Aarav Sharma',
            phone: '9845011122',
            checkIn: thisMonday,
            checkOut: addDays(thisMonday, 4),
            status: 'Checked-In'
          },
          {
            id: 'BK-502',
            roomId: 'rm-102',
            guestName: 'Rohan Verma',
            phone: '9845022233',
            checkIn: addDays(thisMonday, 3),
            checkOut: addDays(thisMonday, 6),
            status: 'Booked'
          },
          {
            id: 'BK-503',
            roomId: 'rm-201',
            guestName: 'Meera Nair',
            phone: '9880133344',
            checkIn: thisMonday,
            checkOut: addDays(thisMonday, 5),
            status: 'Checked-In'
          },
          {
            id: 'BK-504',
            roomId: 'rm-202',
            guestName: 'Devika Joshi',
            phone: '9900144455',
            checkIn: addDays(thisMonday, 4),
            checkOut: addDays(thisMonday, 7),
            status: 'Booked'
          },
          {
            id: 'BK-505',
            roomId: 'rm-203',
            guestName: 'Kabir Malhotra',
            phone: '9741055566',
            checkIn: addDays(thisMonday, 1),
            checkOut: addDays(thisMonday, 5),
            status: 'Checked-In'
          },
          {
            id: 'BK-506',
            roomId: 'rm-301',
            guestName: 'Priya Menon',
            phone: '9845566677',
            checkIn: thisMonday,
            checkOut: addDays(thisMonday, 2),
            status: 'Checked-Out'
          },
          {
            id: 'BK-507',
            roomId: 'rm-302',
            guestName: 'Ananya Rao',
            phone: '9886077788',
            checkIn: addDays(thisMonday, 1),
            checkOut: addDays(thisMonday, 6),
            status: 'Checked-In'
          },
          {
            id: 'BK-508',
            roomId: 'rm-401',
            guestName: 'Vikramaditya Sen',
            phone: '9900288899',
            checkIn: addDays(thisMonday, 2),
            checkOut: addDays(thisMonday, 7),
            status: 'Checked-In'
          }
        ];

        const today = toISODate(new Date());
        const products = [
          { id: 'p01', name: 'Artisan Butter Croissant', category: 'Fresh & Bakery', unit: 'Box of 2', price: 240, stock: 7, shape: 'arch', dietary: 'Veg', expiry: addDays(today, 3), gstRate: 5 },
          { id: 'p02', name: 'Sourdough Country Loaf', category: 'Fresh & Bakery', unit: '400 g', price: 210, stock: 2, shape: 'bars', dietary: 'Veg', expiry: addDays(today, 4), gstRate: 5 },
          { id: 'p03', name: 'Coorg Cold Brew Bottle', category: 'Dairy & Cold Brew', unit: '250 ml', price: 195, stock: 9, shape: 'bottle', dietary: 'Veg', expiry: addDays(today, 18), gstRate: 5 },
          { id: 'p04', name: 'Greek Honey Yogurt Cup', category: 'Dairy & Cold Brew', unit: '150 g', price: 145, stock: 1, shape: 'cup', dietary: 'Veg', expiry: addDays(today, 7), gstRate: 5 },
          { id: 'p05', name: 'Truffle Sea Salt Makhana', category: 'Snacks & Treats', unit: '90 g tin', price: 220, stock: 6, shape: 'dots', dietary: 'Veg', expiry: addDays(today, 120), gstRate: 5 },
          { id: 'p06', name: '70% Single-Origin Dark Chocolate', category: 'Snacks & Treats', unit: '85 g bar', price: 310, stock: 2, shape: 'grid', dietary: 'Veg', expiry: addDays(today, 180), gstRate: 5 },
          { id: 'p07', name: 'Pistachio Baklava Bites', category: 'Snacks & Treats', unit: '6 pieces', price: 380, stock: 0, shape: 'diamond', dietary: 'Veg', expiry: addDays(today, 14), gstRate: 5 },
          { id: 'p08', name: 'Himalayan Sparkling Water', category: 'Beverages', unit: '750 ml glass', price: 160, stock: 14, shape: 'drop', dietary: 'Veg', expiry: addDays(today, 365), gstRate: 5 },
          { id: 'p09', name: 'Darjeeling First Flush Iced Tea', category: 'Beverages', unit: '330 ml', price: 180, stock: 2, shape: 'leaf', dietary: 'Veg', expiry: addDays(today, 90), gstRate: 5 },
          { id: 'p10', name: 'Fresh Valencia Orange Juice', category: 'Beverages', unit: '300 ml', price: 210, stock: 0, shape: 'circle', dietary: 'Veg', expiry: addDays(today, 2), gstRate: 5 },
          { id: 'p11', name: 'Vetiver & Cedarwood Hand Balm', category: 'Personal Care', unit: '75 ml tube', price: 450, stock: 5, shape: 'wave', dietary: 'Veg', expiry: addDays(today, 540), gstRate: 18 },
          { id: 'p12', name: 'Silk Sleep Mask — Periwinkle', category: 'Personal Care', unit: '1 unit', price: 690, stock: 1, shape: 'ring', dietary: 'Non-Food', expiry: 'N/A', gstRate: 18 },
          { id: 'p13', name: '65W GaN Universal Travel Adapter', category: 'Travel & Tech', unit: 'USB-C + PD', price: 1450, stock: 4, shape: 'stack', dietary: 'Non-Food', expiry: 'N/A', gstRate: 18 },
          { id: 'p14', name: 'Braided USB-C Fast Cable', category: 'Travel & Tech', unit: '1.5 m', price: 490, stock: 8, shape: 'triangle', dietary: 'Non-Food', expiry: 'N/A', gstRate: 18 },
          { id: 'p15', name: 'Smoked Chicken Caesar Roll', category: 'Snacks & Treats', unit: '1 large roll', price: 340, stock: 5, shape: 'bars', dietary: 'Non-Veg', expiry: addDays(today, 1), gstRate: 5 }
        ];

        const orders = [
          {
            id: 'ORD-901',
            bookingId: 'BK-503',
            roomId: 'rm-201',
            roomNumber: '201',
            roomType: 'Deluxe Queen',
            customerName: 'Meera Nair',
            items: [
              { productId: 'p03', name: 'Coorg Cold Brew Bottle', qty: 2, price: 195 },
              { productId: 'p01', name: 'Artisan Butter Croissant', qty: 1, price: 240 }
            ],
            total: 630,
            timestamp: new Date(Date.now() - 1000 * 60 * 95).toLocaleString('en-IN')
          },
          {
            id: 'ORD-902',
            bookingId: 'BK-507',
            roomId: 'rm-302',
            roomNumber: '302',
            roomType: 'Heritage Suite',
            customerName: 'Ananya Rao',
            items: [
              { productId: 'p11', name: 'Vetiver & Cedarwood Hand Balm', qty: 1, price: 450 },
              { productId: 'p08', name: 'Himalayan Sparkling Water', qty: 2, price: 160 }
            ],
            total: 770,
            timestamp: new Date(Date.now() - 1000 * 60 * 50).toLocaleString('en-IN')
          },
          {
            id: 'ORD-903',
            bookingId: 'BK-508',
            roomId: 'rm-401',
            roomNumber: '401',
            roomType: 'Penthouse Duplex',
            customerName: 'Vikramaditya Sen',
            items: [
              { productId: 'p13', name: '65W GaN Universal Travel Adapter', qty: 1, price: 1450 },
              { productId: 'p05', name: 'Truffle Sea Salt Makhana', qty: 2, price: 220 }
            ],
            total: 1890,
            timestamp: new Date(Date.now() - 1000 * 60 * 18).toLocaleString('en-IN')
          }
        ];

        return {
          activeModule: 'storefront',
          activeGuestBookingId: null, // Must verify a Checked-In room to buy
          store: {
            products,
            cart: {}, // { productId: qty }
            orders,
            selectedCategory: 'All',
            searchQuery: '',
            deliveryTargetMinutes: 5
          },
          hotel: {
            roomTypes,
            rooms,
            datePrices,
            bookings,
            weekStart: thisMonday,
            calendarTypeFilter: 'All',
            purchasesView: 'itemized', // 'itemized' | 'summary'
            purchasesSearch: '',
            paymentGateway: 'Demo gateway',
            channel: {
              name: 'Booking.com',
              mode: 'Demo sync',
              propertyId: '',
              lastSynced: null
            }
          }
        };
      }

      /* ----------------------------------------------------------------------
         4. STATE PERSISTENCE & HELPERS
         ---------------------------------------------------------------------- */
      let state = loadState();
      let gateErrorMsg = '';
      let lastReceipt = null;

      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return createSeedState();
          const parsed = JSON.parse(raw);
          if (!parsed.store || !parsed.hotel || !parsed.hotel.roomTypes) return createSeedState();
          parsed.store.deliveryTargetMinutes = parsed.store.deliveryTargetMinutes || 5;
          const seededProducts = createSeedState().store.products;
          seededProducts.forEach((seededProduct) => {
            if (!parsed.store.products.some((product) => product.id === seededProduct.id)) {
              parsed.store.products.push(seededProduct);
            }
          });
          parsed.store.products = parsed.store.products.map((product) => {
            if (product.dietary && product.expiry) return product;
            const foodCategory = ['Fresh & Bakery', 'Dairy & Cold Brew', 'Snacks & Treats', 'Beverages'].includes(product.category);
            return {
              ...product,
              dietary: foodCategory ? 'Veg' : 'Non-Food',
              expiry: foodCategory ? addDays(toISODate(new Date()), 30) : 'N/A',
              gstRate: foodCategory ? 5 : 18
            };
          });
          parsed.hotel.paymentGateway = parsed.hotel.paymentGateway || 'Demo gateway';
          parsed.hotel.channel = parsed.hotel.channel || { name: 'Booking.com', mode: 'Demo sync', propertyId: '', lastSynced: null };
          parsed.hotel.bookings.forEach((booking) => ensureGSTInvoice(booking));
          return parsed;
        } catch (err) {
          return createSeedState();
        }
      }

      function saveState() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (err) {
          // Ignore storage quota errors
        }
      }

      let toastTimer = null;
      function showToast(msg) {
        const el = document.getElementById('toastBar');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
      }

      function getRoomById(roomId) {
        return state.hotel.rooms.find((r) => r.id === roomId);
      }

      function getRoomTypeById(typeId) {
        return state.hotel.roomTypes.find((t) => t.id === typeId) || {
          id: 'unknown',
          name: 'Standard',
          area: 250,
          maxGuests: 2,
          amenities: 'Wi-Fi',
          basePrice: 2800,
          planShape: 'twin'
        };
      }

      function getActiveVerifiedBooking() {
        if (!state.activeGuestBookingId) return null;
        const bk = state.hotel.bookings.find((b) => b.id === state.activeGuestBookingId);
        if (!bk || bk.status !== 'Checked-In') {
          state.activeGuestBookingId = null;
          state.store.cart = {};
          saveState();
          return null;
        }
        return bk;
      }

      function getRoomDatePrice(room, dateStr) {
        const key = `${room.id}_${dateStr}`;
        if (state.hotel.datePrices[key] !== undefined) {
          return { price: Number(state.hotel.datePrices[key]), isOverride: true };
        }
        return { price: Number(getRoomTypeById(room.typeId).basePrice), isOverride: false };
      }

      function calculateStayCost(room, checkIn, checkOut) {
        const nights = getDatesBetween(checkIn, checkOut);
        let total = 0;
        const breakdown = nights.map((d) => {
          const info = getRoomDatePrice(room, d);
          total += info.price;
          return { date: d, price: info.price, isOverride: info.isOverride };
        });
        return { nightsCount: nights.length, total, breakdown };
      }

      function getOrdersForBooking(bookingId) {
        return state.store.orders.filter((o) => o.bookingId === bookingId);
      }

      /* ----------------------------------------------------------------------
         5. FLAT-GEOMETRIC SVG ILLUSTRATIONS (PRODUCTS & ROOM PLANS)
         ---------------------------------------------------------------------- */
      function renderProductSVG(shape) {
        const map = {
          arch: `<path d="M56 92 L56 54 A44 44 0 0 1 144 54 L144 92 Z" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/><line x1="80" y1="48" x2="96" y2="70" stroke="#242b68" stroke-width="2"/><line x1="106" y1="42" x2="122" y2="64" stroke="#242b68" stroke-width="2"/>`,
          bars: `<rect x="52" y="28" width="96" height="16" fill="#dde833" stroke="#242b68" stroke-width="2"/><rect x="52" y="50" width="96" height="16" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/><rect x="52" y="72" width="96" height="16" fill="#5767c2" stroke="#242b68" stroke-width="2"/>`,
          bottle: `<rect x="82" y="40" width="36" height="52" fill="#dde833" stroke="#242b68" stroke-width="2"/><rect x="90" y="22" width="20" height="18" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/>`,
          cup: `<path d="M68 38 H124 V70 A28 28 0 0 1 68 70 Z" fill="#5767c2" stroke="#242b68" stroke-width="2"/><rect x="84" y="24" width="24" height="8" fill="#dde833" stroke="#242b68" stroke-width="2"/>`,
          dots: `<circle cx="76" cy="54" r="16" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/><circle cx="116" cy="48" r="18" fill="#dde833" stroke="#242b68" stroke-width="2"/><circle cx="98" cy="78" r="14" fill="#ffffff" stroke="#242b68" stroke-width="2"/>`,
          grid: `<rect x="64" y="24" width="72" height="68" fill="#ffffff" stroke="#242b68" stroke-width="2"/><rect x="64" y="24" width="36" height="34" fill="#5767c2" stroke="#242b68" stroke-width="2"/><rect x="100" y="58" width="36" height="34" fill="#dde833" stroke="#242b68" stroke-width="2"/>`,
          diamond: `<polygon points="100,18 144,58 100,98 56,58" fill="#dde833" stroke="#242b68" stroke-width="2"/><polygon points="100,36 122,58 100,80 78,58" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/>`,
          drop: `<path d="M100 20 C124 52 130 68 130 76 A30 30 0 0 1 70 76 C70 68 76 52 100 20 Z" fill="#5767c2" stroke="#242b68" stroke-width="2"/><circle cx="92" cy="74" r="7" fill="#dde833"/>`,
          leaf: `<path d="M54 84 Q100 18 146 36 Q128 94 54 84 Z" fill="#dde833" stroke="#242b68" stroke-width="2"/><line x1="54" y1="84" x2="128" y2="46" stroke="#242b68" stroke-width="2"/>`,
          circle: `<circle cx="100" cy="58" r="34" fill="#dde833" stroke="#242b68" stroke-width="2"/><circle cx="122" cy="44" r="14" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/>`,
          wave: `<path d="M44 60 Q72 28 100 60 T156 60 L156 94 L44 94 Z" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/><circle cx="130" cy="34" r="10" fill="#dde833" stroke="#242b68" stroke-width="2"/>`,
          ring: `<circle cx="100" cy="58" r="32" fill="none" stroke="#5767c2" stroke-width="10"/><circle cx="100" cy="58" r="14" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/>`,
          stack: `<rect x="60" y="26" width="80" height="20" fill="#ffffff" stroke="#242b68" stroke-width="2"/><rect x="60" y="48" width="80" height="20" fill="#dde833" stroke="#242b68" stroke-width="2"/><rect x="60" y="70" width="80" height="20" fill="#5767c2" stroke="#242b68" stroke-width="2"/>`,
          triangle: `<polygon points="100,20 144,92 56,92" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/><circle cx="100" cy="68" r="12" fill="#dde833" stroke="#242b68" stroke-width="2"/>`
        };
        return `<svg viewBox="0 0 200 112" width="100%" height="100%" aria-hidden="true">${map[shape] || map.circle}</svg>`;
      }

      function renderRoomPlanSVG(planShape) {
        const plans = {
          twin: `<rect x="8" y="10" width="18" height="38" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/><rect x="34" y="10" width="18" height="38" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/>`,
          queen: `<rect x="12" y="12" width="36" height="36" fill="#dde833" stroke="#242b68" stroke-width="2"/><rect x="16" y="16" width="28" height="10" fill="#ffffff" stroke="#242b68" stroke-width="1.5"/>`,
          king: `<rect x="8" y="10" width="44" height="30" fill="#5767c2" stroke="#242b68" stroke-width="2"/><rect x="8" y="44" width="20" height="8" fill="#dde833" stroke="#242b68" stroke-width="1.5"/>`,
          loft: `<polygon points="8,50 8,22 30,8 52,22 52,50" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/><line x1="8" y1="32" x2="52" y2="32" stroke="#242b68" stroke-width="2"/>`,
          suite: `<rect x="6" y="8" width="26" height="44" fill="#5767c2" stroke="#242b68" stroke-width="2"/><rect x="32" y="8" width="22" height="22" fill="#dde833" stroke="#242b68" stroke-width="2"/><rect x="32" y="30" width="22" height="22" fill="#fbb3c9" stroke="#242b68" stroke-width="2"/>`,
          penthouse: `<rect x="6" y="6" width="48" height="48" fill="#dde833" stroke="#242b68" stroke-width="2"/><rect x="14" y="14" width="32" height="32" fill="#5767c2" stroke="#242b68" stroke-width="2"/><circle cx="30" cy="30" r="7" fill="#fbb3c9" stroke="#242b68" stroke-width="1.5"/>`
        };
        return `<svg class="room-plan-svg" viewBox="0 0 60 60" aria-hidden="true">${plans[planShape] || plans.queen}</svg>`;
      }

      /* ----------------------------------------------------------------------
         6. NAVIGATION, HEADER BADGES & OVERLAY MENU
         ---------------------------------------------------------------------- */
      function updateHeaderUI() {
        const cartCount = Object.values(state.store.cart).reduce((s, q) => s + q, 0);
        document.getElementById('navCartCount').textContent = cartCount;

        const badge = document.getElementById('navGuestBadge');
        const activeBk = getActiveVerifiedBooking();
        if (activeBk) {
          const rm = getRoomById(activeBk.roomId);
          badge.classList.add('verified');
          badge.textContent = `✓ Room ${rm ? rm.number : ''} · ${activeBk.guestName}`;
        } else {
          badge.classList.remove('verified');
          badge.textContent = '🔒 Guest Check-In Required';
        }
      }

      function setActiveModule(mod) {
        state.activeModule = mod;
        saveState();

        document.querySelectorAll('.module-view').forEach((el) => {
          el.classList.toggle('active', el.id === `module-${mod}`);
        });
        document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.module === mod);
        });
        document.querySelectorAll('[data-mobile-module]').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.mobileModule === mod);
        });

        updateHeaderUI();
        if (mod === 'storefront') {
          renderStorefront();
        } else {
          renderHotelDashboard();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      function renderMenuKpis() {
        const checkedInCount = state.hotel.bookings.filter((b) => b.status === 'Checked-In').length;
        const totalRooms = state.hotel.rooms.length;
        const storeRev = state.store.orders.reduce((s, o) => s + o.total, 0);
        const lowStock = state.store.products.filter((p) => p.stock > 0 && p.stock <= 2).length;

        document.getElementById('menuKpiSummary').innerHTML = `
          <div class="menu-kpi-item">
            <div class="eyebrow" style="opacity: 0.8;">Checked-In Guests</div>
            <div class="serif-display" style="font-size: 1.7rem; margin-top: 4px;">${checkedInCount}</div>
          </div>
          <div class="menu-kpi-item">
            <div class="eyebrow" style="opacity: 0.8;">Total Rooms</div>
            <div class="serif-display" style="font-size: 1.7rem; margin-top: 4px;">${totalRooms} (${state.hotel.roomTypes.length} Types)</div>
          </div>
          <div class="menu-kpi-item">
            <div class="eyebrow" style="color: var(--accent-lime);">In-Room Store Rev</div>
            <div class="serif-display" style="font-size: 1.7rem; margin-top: 4px;">${formatINR(storeRev)}</div>
          </div>
          <div class="menu-kpi-item">
            <div class="eyebrow" style="color: var(--accent-pink);">Low Stock SKUs</div>
            <div class="serif-display" style="font-size: 1.7rem; margin-top: 4px;">${lowStock}</div>
          </div>
        `;
      }

      function toggleMenuOverlay(open) {
        if (open) renderMenuKpis();
        const el = document.getElementById('menuOverlay');
        el.classList.toggle('open', open);
        el.setAttribute('aria-hidden', String(!open));
      }

      /* ----------------------------------------------------------------------
         7. MODULE 1: STOREFRONT & STRICT CHECK-IN GATE
         ---------------------------------------------------------------------- */
      function verifyGuestSession(roomNumInput, guestNameInput) {
        gateErrorMsg = '';
        const roomClean = roomNumInput.trim().toLowerCase();
        const nameClean = guestNameInput.trim().toLowerCase();

        const room = state.hotel.rooms.find((r) => r.number.toLowerCase() === roomClean);
        if (!room) {
          gateErrorMsg = `Room "${roomNumInput}" was not found in Pervenche Hotel.`;
          renderCheckInGate();
          return;
        }

        const matchingBookings = state.hotel.bookings.filter(
          (b) => b.roomId === room.id && b.guestName.toLowerCase() === nameClean
        );

        if (matchingBookings.length === 0) {
          gateErrorMsg = `No reservation found for "${guestNameInput}" in Room ${room.number}.`;
          renderCheckInGate();
          return;
        }

        const checkedInBk = matchingBookings.find((b) => b.status === 'Checked-In');
        if (checkedInBk) {
          state.activeGuestBookingId = checkedInBk.id;
          state.store.cart = {};
          lastReceipt = null;
          saveState();
          updateHeaderUI();
          renderStorefront();
          showToast(`Verified: ${checkedInBk.guestName} (Room ${room.number}) — Storefront unlocked!`);
          return;
        }

        const bookedBk = matchingBookings.find((b) => b.status === 'Booked');
        if (bookedBk) {
          gateErrorMsg = `Access denied: ${bookedBk.guestName} (Room ${room.number}) has status "Booked" and has not checked in yet. Please check in at the Hotel Partner Dashboard first.`;
          renderCheckInGate();
          return;
        }

        const outBk = matchingBookings.find((b) => b.status === 'Checked-Out');
        if (outBk) {
          gateErrorMsg = `Access denied: ${outBk.guestName} (Room ${room.number}) has already "Checked-Out". Only currently checked-in guests can order from the storefront.`;
          renderCheckInGate();
          return;
        }
      }

      function renderCheckInGate() {
        const container = document.getElementById('checkinGateContainer');
        const activeBk = getActiveVerifiedBooking();

        if (activeBk) {
          const room = getRoomById(activeBk.roomId);
          const rType = room ? getRoomTypeById(room.typeId) : { name: '' };
          container.classList.add('verified');
          container.innerHTML = `
            <div class="verified-guest-bar">
              <div>
                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                  <span class="pill-lime">Checked-In Verified</span>
                  <span class="pill-navy">Room ${room ? room.number : ''} · ${rType.name}</span>
                  <span class="eyebrow" style="color: var(--ink-muted);">Stay: ${formatShortDate(activeBk.checkIn)} → ${formatShortDate(activeBk.checkOut)}</span>
                </div>
                <div class="serif-display" style="font-size: 1.45rem; margin-top: 6px;">
                  Shopping as ${activeBk.guestName} — purchases charge directly to Room ${room ? room.number : ''}
                </div>
              </div>
              <button type="button" class="btn-outline" id="signOutGuestBtn">Sign Out / Switch Room</button>
            </div>
          `;
          document.getElementById('signOutGuestBtn').addEventListener('click', () => {
            state.activeGuestBookingId = null;
            state.store.cart = {};
            gateErrorMsg = '';
            saveState();
            updateHeaderUI();
            renderStorefront();
            showToast('Signed out of room session.');
          });
          return;
        }

        container.classList.remove('verified');
        const chipsHTML = state.hotel.bookings
          .map((bk) => {
            const rm = getRoomById(bk.roomId);
            const rType = rm ? getRoomTypeById(rm.typeId) : { name: '' };
            const cls =
              bk.status === 'Checked-In'
                ? ''
                : bk.status === 'Booked'
                ? 'status-booked'
                : 'status-out';
            const tag =
              bk.status === 'Checked-In'
                ? '✓ Checked-In'
                : bk.status === 'Booked'
                ? '⏳ Booked'
                : '✕ Checked-Out';
            return `
              <button
                type="button"
                class="guest-chip ${cls}"
                data-quick-room="${rm ? rm.number : ''}"
                data-quick-name="${bk.guestName}"
                title="${rType.name}"
              >
                <span>Rm ${rm ? rm.number : ''} (${rType.name})</span>
                <span>· ${bk.guestName}</span>
                <span style="opacity: 0.75;">[${tag}]</span>
              </button>
            `;
          })
          .join('');

        container.innerHTML = `
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;">
            <div>
              <span class="pill-pink">Hotel Check-In Required to Purchase</span>
              <h2 class="serif-display" style="font-size: 1.45rem; margin-top: 6px;">
                Verify your checked-in room to unlock Add-to-Cart &amp; Checkout
              </h2>
            </div>
            <span class="eyebrow" style="color: var(--ink-muted);">Browsing is open · Purchasing is gated</span>
          </div>

          <form class="gate-form-grid" id="guestVerifyForm">
            <div>
              <label class="label-upper" for="gvRoom">Room Number</label>
              <input type="text" id="gvRoom" class="input-field" placeholder="e.g. 201" required />
            </div>
            <div>
              <label class="label-upper" for="gvName">Guest Full Name</label>
              <input type="text" id="gvName" class="input-field" placeholder="e.g. Meera Nair" required />
            </div>
            <button type="submit" class="btn-primary" style="height: 39px;">Verify Check-In</button>
          </form>

          ${gateErrorMsg ? `<div class="inline-error" style="margin-top: 12px;">${gateErrorMsg}</div>` : ''}

          <div class="quick-chips-row">
            <span class="eyebrow" style="color: var(--ink-muted); margin-right: 4px;">Quick-Verify Guests:</span>
            ${chipsHTML}
          </div>
        `;

        document.getElementById('guestVerifyForm').addEventListener('submit', (e) => {
          e.preventDefault();
          verifyGuestSession(document.getElementById('gvRoom').value, document.getElementById('gvName').value);
        });

        container.querySelectorAll('[data-quick-room]').forEach((btn) => {
          btn.addEventListener('click', () => {
            verifyGuestSession(btn.dataset.quickRoom, btn.dataset.quickName);
          });
        });
      }

      function renderStoreHeroStats() {
        const prods = state.store.products;
        const avail = prods.filter((p) => p.stock > 0).length;
        const low = prods.filter((p) => p.stock > 0 && p.stock <= 2).length;
        const oos = prods.filter((p) => p.stock === 0).length;
        document.getElementById('storeHeroStats').innerHTML = `
          <span class="pill-lime">${avail}/${prods.length} In Stock</span>
          <span class="pill-pink">${low} Low Stock (&le;2)</span>
          <span class="pill-navy">${oos} Out of Stock</span>
        `;
      }

      function renderStoreCategoryBar() {
        document.getElementById('storeCategoryBar').innerHTML = STORE_CATEGORIES.map((c) => {
          const active = state.store.selectedCategory === c.id ? 'active' : '';
          return `
            <button type="button" class="filter-chip ${active}" data-store-cat="${c.id}">
              <span class="pink-disc">${c.code}</span>
              <span>${c.id}</span>
            </button>
          `;
        }).join('');
      }

      function getStockBadgeHTML(stock) {
        if (stock === 0) return `<span class="pill-muted">Out of stock</span>`;
        if (stock === 1) return `<span class="pill-pink">Only 1 left</span>`;
        if (stock === 2) return `<span class="pill-pink">Only 2 left</span>`;
        return `<span class="eyebrow" style="color: var(--ink-muted);">${stock} in stock</span>`;
      }

      function renderProductGrid() {
        const grid = document.getElementById('productGrid');
        const activeBk = getActiveVerifiedBooking();
        const q = state.store.searchQuery.trim().toLowerCase();
        const cat = state.store.selectedCategory;

        const filtered = state.store.products.filter((p) => {
          const matchCat = cat === 'All' || p.category === cat;
          const matchQ = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
          return matchCat && matchQ;
        });

        if (filtered.length === 0) {
          grid.innerHTML = `<div style="grid-column: 1 / -1; padding: 40px; text-align: center;">No products match your filter.</div>`;
          return;
        }

        grid.innerHTML = filtered
          .map((p) => {
            const inCart = state.store.cart[p.id] || 0;
            const isOOS = p.stock === 0;
            const atMax = inCart >= p.stock && p.stock > 0;

            let actionHTML = '';
            if (isOOS) {
              actionHTML = `<button type="button" class="btn-outline" disabled>Out of stock</button>`;
            } else if (!activeBk) {
              actionHTML = `<button type="button" class="btn-outline" disabled title="Verify a Checked-In hotel room above">🔒 Check-In Required</button>`;
            } else if (inCart > 0) {
              actionHTML = `
                <div class="qty-stepper">
                  <button type="button" data-cart-dec="${p.id}" aria-label="Decrease">−</button>
                  <span>${inCart}</span>
                  <button type="button" data-cart-inc="${p.id}" ${atMax ? 'disabled' : ''} aria-label="Increase">+</button>
                </div>
              `;
            } else {
              actionHTML = `<button type="button" class="btn-primary" data-cart-add="${p.id}">Add</button>`;
            }

            return `
              <article class="product-card ${isOOS ? 'out-of-stock' : ''}">
                <div>
                  <div class="product-thumb">${renderProductSVG(p.shape)}</div>
                  <div class="product-meta-row">
                    <span class="eyebrow" style="font-size: 0.64rem; color: var(--ink-muted);">${p.category}</span>
                    ${getStockBadgeHTML(p.stock)}
                  </div>
                  <h3 class="serif-display product-title">${p.name}</h3>
                  <div class="product-unit">${p.unit}</div>
                  <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;">
                    <span class="pill-${p.dietary === 'Veg' ? 'lime' : 'muted'}" style="font-size: 0.68rem;">${p.dietary === 'Veg' ? '● Veg' : p.dietary === 'Non-Food' ? 'Non-Food' : '● Non-Veg'}</span>
                    ${p.expiry && p.expiry !== 'N/A' ? `<span class="pill-muted" style="font-size: 0.68rem;">Expiry ${formatShortDate(p.expiry)}</span>` : ''}
                  </div>
                </div>
                <div>
                  ${atMax ? `<div class="stock-cap-note" style="margin-bottom: 8px;">Max available stock reached</div>` : ''}
                  <div class="product-footer">
                    <span class="pill-lime">${formatINR(p.price)}</span>
                    ${actionHTML}
                  </div>
                </div>
              </article>
            `;
          })
          .join('');
      }

      function renderStoreOrdersLedger() {
        const orders = state.store.orders;
        document.getElementById('storeOrdersCount').textContent = `${orders.length} Order${orders.length === 1 ? '' : 's'}`;
        const tbody = document.getElementById('storeOrdersTbody');

        if (orders.length === 0) {
          tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 24px;">No room deliveries yet.</td></tr>`;
          return;
        }

        tbody.innerHTML = orders
          .map((o) => {
            const itemsStr = o.items.map((i) => `${i.name} ×${i.qty}`).join(', ');
            return `
              <tr>
                <td><strong>${o.id}</strong></td>
                <td>${o.customerName}</td>
                <td><span class="pill-navy">Room ${o.roomNumber}</span> <span style="font-size: 0.78rem; color: var(--ink-muted);">${o.roomType}</span></td>
                <td>${itemsStr}</td>
                <td><span class="pill-lime">${formatINR(o.total)}</span></td>
                <td style="font-size: 0.78rem; color: var(--ink-muted);">
                  <strong style="color: var(--periwinkle);">${o.deliveryStatus || 'Delivered in 5 min'}</strong><br />${o.timestamp}
                </td>
              </tr>
            `;
          })
          .join('');
      }

      function renderStorefront() {
        updateHeaderUI();
        renderStoreHeroStats();
        renderCheckInGate();
        renderStoreCategoryBar();
        renderProductGrid();
        renderStoreOrdersLedger();
      }

      /* ----------------------------------------------------------------------
         8. CART DRAWER & ATOMIC CHECKOUT
         ---------------------------------------------------------------------- */
      function updateCartQty(productId, delta) {
        const activeBk = getActiveVerifiedBooking();
        if (!activeBk) {
          showToast('Please verify a Checked-In hotel room first.');
          return;
        }
        const prod = state.store.products.find((p) => p.id === productId);
        if (!prod) return;

        const current = state.store.cart[productId] || 0;
        const next = current + delta;

        if (next > prod.stock) {
          showToast(`Cannot exceed available stock (${prod.stock}) for ${prod.name}.`);
          return;
        }
        if (next <= 0) {
          delete state.store.cart[productId];
        } else {
          state.store.cart[productId] = next;
        }

        lastReceipt = null;
        saveState();
        renderStorefront();
        if (document.getElementById('cartDrawerBackdrop').classList.contains('open')) {
          renderCartDrawer();
        }
      }

      function openCartDrawer() {
        renderCartDrawer();
        const el = document.getElementById('cartDrawerBackdrop');
        el.classList.add('open');
        el.setAttribute('aria-hidden', 'false');
      }

      function closeCartDrawer() {
        const el = document.getElementById('cartDrawerBackdrop');
        el.classList.remove('open');
        el.setAttribute('aria-hidden', 'true');
      }

      function renderCartDrawer() {
        const body = document.getElementById('cartDrawerBody');
        const activeBk = getActiveVerifiedBooking();

        if (lastReceipt) {
          body.innerHTML = `
            <div class="summary-box">
              <span class="pill-lime" style="width: fit-content;">Room Order Confirmed</span>
              <h3 class="serif-display" style="font-size: 1.6rem; margin-top: 6px;">${lastReceipt.id}</h3>
              <p style="font-size: 0.85rem;">
                Charged to <strong>Room ${lastReceipt.roomNumber} (${lastReceipt.roomType})</strong> for <strong>${lastReceipt.customerName}</strong>. Stock deducted atomically.
              </p>
              <div class="summary-box" style="margin-top: 8px; border-left: 5px solid var(--accent-lime);">
                <span class="pill-lime">Instant Delivery · 5 Minutes</span>
                <div style="font-size: 0.82rem; margin-top: 7px;" data-live-delivery="${lastReceipt.id}" data-delivery-eta="${lastReceipt.deliveryEta}"><strong>${lastReceipt.deliveryStatus}</strong> · Estimated arrival in ${lastReceipt.deliveryMinutes} minutes</div>
              </div>
              <div style="border-top: var(--hairline-soft); padding-top: 10px; margin-top: 6px;">
                ${lastReceipt.items
                  .map((i) => `<div class="summary-line"><span>${i.name} × ${i.qty}</span><span>${formatINR(i.price * i.qty)}</span></div>`)
                  .join('')}
                <div class="summary-line total">
                  <span>Total Charged to Room</span>
                  <span class="pill-lime">${formatINR(lastReceipt.total)}</span>
                </div>
              </div>
              <button type="button" class="btn-primary" style="width: 100%; margin-top: 10px;" id="closeReceiptBtn">Done</button>
            </div>
          `;
          document.getElementById('closeReceiptBtn').addEventListener('click', () => {
            lastReceipt = null;
            closeCartDrawer();
          });
          return;
        }

        if (!activeBk) {
          body.innerHTML = `
            <div class="inline-error">
              Hotel Check-In Required: Only guests currently checked into a Pervenche room can add items or checkout.
            </div>
            <button type="button" class="btn-primary" id="goVerifyBtn">Go to Check-In Gate</button>
          `;
          document.getElementById('goVerifyBtn').addEventListener('click', () => {
            closeCartDrawer();
            setActiveModule('storefront');
          });
          return;
        }

        const room = getRoomById(activeBk.roomId);
        const rType = room ? getRoomTypeById(room.typeId) : { name: '' };
        const entries = Object.entries(state.store.cart);

        if (entries.length === 0) {
          body.innerHTML = `
            <div class="summary-box">
              <span class="eyebrow" style="color: var(--ink-muted);">Delivering To</span>
              <strong>${activeBk.guestName} · Room ${room ? room.number : ''} (${rType.name})</strong>
            </div>
            <p style="text-align: center; padding: 32px 0; color: var(--ink-muted);">Your cart is empty. Add available items from the storefront.</p>
          `;
          return;
        }

        let total = 0;
        const itemsHTML = entries
          .map(([pid, qty]) => {
            const p = state.store.products.find((x) => x.id === pid);
            if (!p) return '';
            total += p.price * qty;
            const atMax = qty >= p.stock;
            return `
              <div class="cart-item-row">
                <div style="flex: 1;">
                  <div style="font-weight: 700;">${p.name}</div>
                  <div style="font-size: 0.76rem; color: var(--ink-muted);">${formatINR(p.price)} each · ${p.stock} available</div>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <div class="qty-stepper">
                    <button type="button" data-cart-dec="${p.id}">−</button>
                    <span>${qty}</span>
                    <button type="button" data-cart-inc="${p.id}" ${atMax ? 'disabled' : ''}>+</button>
                  </div>
                  <button type="button" data-cart-remove="${p.id}" style="font-size: 0.72rem; text-decoration: underline;">Remove</button>
                </div>
              </div>
            `;
          })
          .join('');

        body.innerHTML = `
          <div class="summary-box" style="border-left: 5px solid var(--accent-lime);">
            <span class="eyebrow" style="color: var(--ink-muted);">In-Room Delivery Target</span>
            <div style="font-weight: 700;">${activeBk.guestName}</div>
            <div style="font-size: 0.82rem;">Room ${room ? room.number : ''} · ${rType.name}</div>
          </div>

          <div>${itemsHTML}</div>

          <div class="summary-box">
            <div class="summary-line">
              <span>Instant In-Room Delivery</span>
              <span class="pill-lime">Within 5 minutes</span>
            </div>
            <div class="summary-line total">
              <span>Room Folio Charge</span>
              <span class="pill-lime">${formatINR(total)}</span>
            </div>
          </div>

          <div id="checkoutErr" class="inline-error" style="display: none;"></div>
          <button type="button" class="btn-primary" id="confirmCheckoutBtn" style="width: 100%; padding: 13px;">
            Confirm &amp; Charge to Room ${room ? room.number : ''} · ${formatINR(total)}
          </button>
        `;

        document.getElementById('confirmCheckoutBtn').addEventListener('click', handleAtomicCheckout);
      }

      function handleAtomicCheckout() {
        const errEl = document.getElementById('checkoutErr');
        errEl.style.display = 'none';

        const activeBk = getActiveVerifiedBooking();
        if (!activeBk || activeBk.status !== 'Checked-In') {
          errEl.textContent = 'Checkout blocked: Guest is no longer Checked-In.';
          errEl.style.display = 'block';
          return;
        }

        const entries = Object.entries(state.store.cart);
        if (entries.length === 0) return;

        // Re-validate live stock
        for (const [pid, qty] of entries) {
          const prod = state.store.products.find((p) => p.id === pid);
          if (!prod || qty > prod.stock) {
            errEl.textContent = `Stock changed: "${prod ? prod.name : 'Item'}" only has ${prod ? prod.stock : 0} left.`;
            errEl.style.display = 'block';
            return;
          }
        }

        // Atomic stock deduction
        let total = 0;
        const orderItems = [];
        for (const [pid, qty] of entries) {
          const prod = state.store.products.find((p) => p.id === pid);
          prod.stock -= qty;
          total += prod.price * qty;
          orderItems.push({ productId: prod.id, name: prod.name, qty, price: prod.price, dietary: prod.dietary, expiry: prod.expiry, gstRate: prod.gstRate });
        }

        const room = getRoomById(activeBk.roomId);
        const rType = room ? getRoomTypeById(room.typeId) : { name: '' };

        const newOrder = {
          id: 'ORD-' + Math.floor(100 + Math.random() * 900),
          bookingId: activeBk.id,
          roomId: activeBk.roomId,
          roomNumber: room ? room.number : 'N/A',
          roomType: rType.name,
          customerName: activeBk.guestName,
          items: orderItems,
          total,
          timestamp: new Date().toLocaleString('en-IN'),
          deliveryStatus: 'Out for delivery',
          deliveryMinutes: state.store.deliveryTargetMinutes,
          deliveryEta: Date.now() + state.store.deliveryTargetMinutes * 60 * 1000,
          paymentMethod: 'Room Folio'
        };

        state.store.orders.unshift(newOrder);
        state.store.cart = {};
        lastReceipt = newOrder;
        saveState();

        renderStorefront();
        renderCartDrawer();
        showToast(`Order ${newOrder.id} charged to Room ${newOrder.roomNumber}!`);
      }

      /* ----------------------------------------------------------------------
         9. MODULE 2: HOTEL PARTNER DASHBOARD RENDERING
         ---------------------------------------------------------------------- */
      function findBookingForRoomOnDate(roomId, dateStr) {
        return state.hotel.bookings.find(
          (b) => b.roomId === roomId && dateStr >= b.checkIn && dateStr < b.checkOut
        );
      }

      function renderBookingChannel() {
        const panel = document.getElementById('bookingChannelPanel');
        const status = document.getElementById('bookingChannelStatus');
        if (!panel || !status) return;

        const channel = state.hotel.channel;
        const nextDates = Array.from({ length: 7 }, (_, i) => addDays(state.hotel.weekStart, i));
        const availability = nextDates.map((date) => {
          const available = state.hotel.rooms.filter((room) => !findBookingForRoomOnDate(room.id, date)).length;
          return { date, available };
        });
        const totalAvailable = availability.reduce((sum, day) => sum + day.available, 0);
        status.textContent = channel.mode === 'Live sync' ? 'Live Sync Ready' : 'Demo Channel Ready';

        panel.innerHTML = `
          <div class="mgmt-grid-3">
            <div class="summary-box">
              <span class="eyebrow" style="color: var(--ink-muted);">Property Channel</span>
              <div class="serif-display" style="font-size: 1.25rem; margin-top: 5px;">${channel.name}</div>
              <div style="font-size: 0.78rem; margin-top: 6px;">${channel.mode}</div>
              <button type="button" class="btn-outline" style="width: 100%; margin-top: 10px;" id="openBookingComBtn">Open Booking.com Extranet</button>
            </div>
            <div class="summary-box">
              <span class="eyebrow" style="color: var(--ink-muted);">Next 7 Nights</span>
              <div class="serif-display" style="font-size: 2rem; margin-top: 5px;">${totalAvailable}</div>
              <div style="font-size: 0.78rem;">available room-nights</div>
              <button type="button" class="btn-primary" style="width: 100%; margin-top: 10px;" id="exportBookingAvailabilityBtn">Export Availability</button>
            </div>
            <div class="summary-box">
              <span class="eyebrow" style="color: var(--ink-muted);">Channel Booking</span>
              <div style="font-size: 0.78rem; margin-top: 7px;">Create a booking that is tagged to Booking.com and deducts room availability.</div>
              <button type="button" class="btn-lime" style="width: 100%; margin-top: 10px;" id="createBookingComBookingBtn">+ Booking.com Booking</button>
            </div>
          </div>
          <div class="data-table-wrap" style="margin-top: 12px;">
            <table class="data-table"><thead><tr><th>Date</th><th>Available Rooms</th><th>Channel Status</th></tr></thead>
              <tbody>${availability.map((day) => `<tr><td>${formatShortDate(day.date)}</td><td>${day.available}</td><td>${day.available > 0 ? '<span class="pill-lime">Bookable</span>' : '<span class="pill-pink">Sold out</span>'}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        `;

        document.getElementById('openBookingComBtn').addEventListener('click', () => {
          window.open('https://admin.booking.com/hotel/hoteladmin_extranet_ng/manage/home.html', '_blank', 'noopener,noreferrer');
        });
        document.getElementById('exportBookingAvailabilityBtn').addEventListener('click', () => {
          const payload = JSON.stringify({ property: 'Pervenche Hotel', channel: 'Booking.com', currency: 'INR', availability }, null, 2);
          const blob = new Blob([payload], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'pervenche-booking-com-availability.json';
          link.click();
          URL.revokeObjectURL(url);
          channel.lastSynced = new Date().toISOString();
          saveState();
          showToast('Booking.com availability export downloaded.');
        });
        document.getElementById('createBookingComBookingBtn').addEventListener('click', () => openNewBookingModal(null, null, 'Booking.com'));
      }

      function hasBookingConflict(roomId, checkIn, checkOut, ignoreBookingId = null) {
        const nights = getDatesBetween(checkIn, checkOut);
        for (const d of nights) {
          const found = state.hotel.bookings.find(
            (b) => b.id !== ignoreBookingId && b.roomId === roomId && d >= b.checkIn && d < b.checkOut
          );
          if (found) return d;
        }
        return null;
      }

      function renderHotelDashboard() {
        const weekDates = Array.from({ length: 7 }, (_, i) => addDays(state.hotel.weekStart, i));
        const allRooms = state.hotel.rooms;
        const totalRoomNights = allRooms.length * 7;

        let occupiedNights = 0;
        let weeklyRoomRev = 0;
        const dayOccCounts = Array(7).fill(0);

        allRooms.forEach((rm) => {
          weekDates.forEach((d, idx) => {
            const bk = findBookingForRoomOnDate(rm.id, d);
            if (bk && (bk.status === 'Booked' || bk.status === 'Checked-In')) {
              occupiedNights++;
              dayOccCounts[idx]++;
              weeklyRoomRev += getRoomDatePrice(rm, d).price;
            }
          });
        });

        const occPct = totalRoomNights > 0 ? (occupiedNights / totalRoomNights) * 100 : 0;
        const checkedInGuests = state.hotel.bookings.filter((b) => b.status === 'Checked-In').length;
        const totalStoreRev = state.store.orders.reduce((s, o) => s + o.total, 0);

        // 1. Occupancy KPI Band
        document.getElementById('weeklyOccupancyPct').textContent = `${occPct.toFixed(1)}%`;
        document.getElementById('weeklyOccupancyBar').style.width = `${Math.min(100, occPct)}%`;
        document.getElementById('displayedWeekRangeLabel').textContent =
          `${formatShortDate(weekDates[0])} — ${formatShortDate(weekDates[6])} · ${occupiedNights} / ${totalRoomNights} Room-Nights`;

        document.getElementById('hotelKpiGrid').innerHTML = `
          <div class="kpi-cell">
            <div class="eyebrow" style="opacity: 0.8;">Checked-In Guests</div>
            <div class="serif-display" style="font-size: 1.65rem; margin-top: 2px;">${checkedInGuests}</div>
          </div>
          <div class="kpi-cell">
            <div class="eyebrow" style="color: var(--accent-pink);">Total Rooms</div>
            <div class="serif-display" style="font-size: 1.65rem; margin-top: 2px;">${allRooms.length} (${state.hotel.roomTypes.length} Types)</div>
          </div>
          <div class="kpi-cell">
            <div class="eyebrow" style="color: var(--accent-lime);">Weekly Room Rev</div>
            <div class="serif-display" style="font-size: 1.65rem; margin-top: 2px;">${formatINR(weeklyRoomRev)}</div>
          </div>
          <div class="kpi-cell">
            <div class="eyebrow" style="color: var(--accent-lime);">Storefront Room Rev</div>
            <div class="serif-display" style="font-size: 1.65rem; margin-top: 2px;">${formatINR(totalStoreRev)}</div>
          </div>
        `;

        // 2. 7-Day Daily Occupancy Strip
        document.getElementById('dayByDayOccStrip').innerHTML = weekDates
          .map((d, idx) => {
            const pct = allRooms.length > 0 ? Math.round((dayOccCounts[idx] / allRooms.length) * 100) : 0;
            return `
              <div class="day-occ-cell">
                <div class="eyebrow" style="font-size: 0.65rem; opacity: 0.85;">${formatDayName(d)} ${formatShortDate(d)}</div>
                <div class="serif-display" style="font-size: 1.2rem; margin-top: 2px; color: ${pct >= 60 ? 'var(--accent-lime)' : '#ffffff'};">${pct}%</div>
              </div>
            `;
          })
          .join('');

        // 3. Calendar Room Type Filter Pills
        const filterTypes = [{ id: 'All', name: 'All Types' }, ...state.hotel.roomTypes];
        document.getElementById('calendarRoomTypeFilters').innerHTML = filterTypes
          .map((t, idx) => {
            const active = state.hotel.calendarTypeFilter === t.id ? 'active' : '';
            const code = idx === 0 ? '★' : String(idx).padStart(2, '0');
            return `
              <button type="button" class="filter-chip ${active}" data-cal-type="${t.id}">
                <span class="pink-disc">${code}</span>
                <span>${t.name}</span>
              </button>
            `;
          })
          .join('');

        // 4. 7-Day Calendar Matrix
        const visibleRooms =
          state.hotel.calendarTypeFilter === 'All'
            ? allRooms
            : allRooms.filter((r) => r.typeId === state.hotel.calendarTypeFilter);

        const theadCols = weekDates
          .map((d, idx) => {
            const pct = allRooms.length > 0 ? Math.round((dayOccCounts[idx] / allRooms.length) * 100) : 0;
            return `
              <th>
                <div class="eyebrow">${formatDayName(d)}</div>
                <div style="font-weight: 700; font-size: 0.85rem;">${formatShortDate(d)}</div>
                <div class="eyebrow" style="font-size: 0.62rem; color: var(--ink-muted);">${pct}% occ</div>
              </th>
            `;
          })
          .join('');

        const tbodyRows =
          visibleRooms.length === 0
            ? `<tr><td colspan="8" style="padding: 28px; text-align: center;">No rooms in this category.</td></tr>`
            : visibleRooms
                .map((rm) => {
                  const rType = getRoomTypeById(rm.typeId);
                  const cells = weekDates
                    .map((d) => {
                      const bk = findBookingForRoomOnDate(rm.id, d);
                      if (bk) {
                        const cls =
                          bk.status === 'Checked-In'
                            ? ''
                            : bk.status === 'Booked'
                            ? 'status-booked'
                            : 'status-out';
                        const bkOrders = getOrdersForBooking(bk.id);
                        const orderTotal = bkOrders.reduce((s, o) => s + o.total, 0);
                        const orderPill =
                          bkOrders.length > 0
                            ? `<span class="cal-order-pill">${bkOrders.length} order${bkOrders.length > 1 ? 's' : ''} · ${formatINR(orderTotal)}</span>`
                            : '';
                        return `
                          <td class="cal-cell-booked" data-view-booking="${bk.id}">
                            <div class="booking-block ${cls}">
                              <div style="font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${bk.guestName}</div>
                              <div style="font-size: 0.64rem; opacity: 0.9;">${bk.status}</div>
                              ${orderPill}
                            </div>
                          </td>
                        `;
                      }
                      const pInfo = getRoomDatePrice(rm, d);
                      return `
                        <td class="cal-cell-avail" data-avail-room="${rm.id}" data-avail-date="${d}">
                          ${
                            pInfo.isOverride
                              ? `<span class="pill-lime" style="font-size: 0.74rem; padding: 2px 8px;">${formatINR(pInfo.price)}</span>`
                              : `<span style="font-weight: 700; font-size: 0.82rem;">${formatINR(pInfo.price)}</span>`
                          }
                        </td>
                      `;
                    })
                    .join('');

                  return `
                    <tr>
                      <td class="room-row-head">
                        <div class="serif-display" style="font-size: 1.15rem;">Room ${rm.number}</div>
                        <div class="eyebrow" style="font-size: 0.64rem; color: var(--ink-muted); margin-top: 2px;">${rType.name}</div>
                        <div style="font-size: 0.72rem; color: var(--periwinkle); font-weight: 600;">Base ${formatINR(rType.basePrice)}</div>
                      </td>
                      ${cells}
                    </tr>
                  `;
                })
                .join('');

        document.getElementById('hotelCalendarTable').innerHTML = `
          <thead>
            <tr>
              <th><span class="eyebrow">Room / Type</span></th>
              ${theadCols}
            </tr>
          </thead>
          <tbody>${tbodyRows}</tbody>
        `;

        // 5. Booking.com Channel Availability
        renderBookingChannel();

        // 6. Room Storefront Purchases Ledger
        renderHotelPurchasesLedger();

        // 7. Room Types & Rooms Directory
        renderRoomTypesDirectory();

        // 7. Populate Management Selects
        document.getElementById('rmTypeSelect').innerHTML = state.hotel.roomTypes
          .map((t) => `<option value="${t.id}">${t.name} (${formatINR(t.basePrice)}/night)</option>`)
          .join('');

        const typeOpts = state.hotel.roomTypes
          .map((t) => `<option value="type:${t.id}">All ${t.name} Rooms</option>`)
          .join('');
        const roomOpts = allRooms
          .map((r) => `<option value="room:${r.id}">Room ${r.number} (${getRoomTypeById(r.typeId).name})</option>`)
          .join('');
        document.getElementById('bpTarget').innerHTML = `<optgroup label="By Room Type">${typeOpts}</optgroup><optgroup label="Individual Room">${roomOpts}</optgroup>`;

        const bpFrom = document.getElementById('bpFrom');
        const bpTo = document.getElementById('bpTo');
        if (!bpFrom.value) bpFrom.value = weekDates[0];
        if (!bpTo.value) bpTo.value = weekDates[0];
      }

      function renderHotelPurchasesLedger() {
        const wrap = document.getElementById('hotelPurchasesTableWrap');
        const q = state.hotel.purchasesSearch.trim().toLowerCase();
        const isItemized = state.hotel.purchasesView === 'itemized';

        document.getElementById('toggleItemizedBtn').className = isItemized ? 'btn-primary' : 'btn-outline';
        document.getElementById('toggleSummaryBtn').className = !isItemized ? 'btn-primary' : 'btn-outline';

        const filtered = state.store.orders.filter((o) => {
          if (!q) return true;
          const itemsText = o.items.map((i) => i.name).join(' ').toLowerCase();
          return (
            o.roomNumber.toLowerCase().includes(q) ||
            o.roomType.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            itemsText.includes(q)
          );
        });

        if (isItemized) {
          const rows =
            filtered.length === 0
              ? `<tr><td colspan="6" style="text-align: center; padding: 24px;">No matching room purchases found.</td></tr>`
              : filtered
                  .map(
                    (o) => `
                <tr>
                  <td><strong>${o.id}</strong></td>
                  <td><span class="pill-navy">Room ${o.roomNumber}</span> <span style="font-size: 0.78rem; color: var(--ink-muted);">${o.roomType}</span></td>
                  <td><strong>${o.customerName}</strong></td>
                  <td>${o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</td>
                  <td><span class="pill-lime">${formatINR(o.total)}</span></td>
                  <td style="font-size: 0.76rem; color: var(--ink-muted);">${o.timestamp}</td>
                </tr>
              `
                  )
                  .join('');

          wrap.innerHTML = `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Room &amp; Room Type</th>
                  <th>Customer</th>
                  <th>Products Bought</th>
                  <th>Total</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          `;
        } else {
          // Summary by Room
          const grouped = {};
          filtered.forEach((o) => {
            const key = `${o.roomNumber}__${o.customerName}`;
            if (!grouped[key]) {
              grouped[key] = {
                roomNumber: o.roomNumber,
                roomType: o.roomType,
                customerName: o.customerName,
                orderCount: 0,
                productMap: {},
                total: 0
              };
            }
            grouped[key].orderCount++;
            grouped[key].total += o.total;
            o.items.forEach((i) => {
              grouped[key].productMap[i.name] = (grouped[key].productMap[i.name] || 0) + i.qty;
            });
          });

          const list = Object.values(grouped);
          const rows =
            list.length === 0
              ? `<tr><td colspan="5" style="text-align: center; padding: 24px;">No room purchase summaries available.</td></tr>`
              : list
                  .map((g) => {
                    const aggItems = Object.entries(g.productMap)
                      .map(([name, qty]) => `${name} ×${qty}`)
                      .join(', ');
                    return `
                      <tr>
                        <td><span class="pill-navy">Room ${g.roomNumber}</span> <span style="font-size: 0.78rem; color: var(--ink-muted);">${g.roomType}</span></td>
                        <td><strong>${g.customerName}</strong></td>
                        <td>${g.orderCount} order${g.orderCount > 1 ? 's' : ''}</td>
                        <td>${aggItems}</td>
                        <td><span class="pill-lime">${formatINR(g.total)}</span></td>
                      </tr>
                    `;
                  })
                  .join('');

          wrap.innerHTML = `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Room &amp; Room Type</th>
                  <th>Customer</th>
                  <th>Order Count</th>
                  <th>Aggregated Products Bought</th>
                  <th>Total Room-Charge</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          `;
        }
      }

      function renderRoomTypesDirectory() {
        const types = state.hotel.roomTypes;
        document.getElementById('roomTypesSummaryBadge').textContent = `${types.length} Room Types · ${state.hotel.rooms.length} Rooms`;

        document.getElementById('roomTypesDirectoryGrid').innerHTML = types
          .map((t) => {
            const roomsOfType = state.hotel.rooms.filter((r) => r.typeId === t.id);
            const tags =
              roomsOfType.length === 0
                ? `<span class="pill-muted">No rooms assigned</span>`
                : roomsOfType.map((r) => `<span class="pill-navy">Room ${r.number}</span>`).join('');

            return `
              <article class="room-type-card">
                <div>
                  <div class="room-type-top">
                    <div>
                      <span class="eyebrow" style="color: var(--ink-muted);">${t.area} sq ft · Max ${t.maxGuests} Guests</span>
                      <h3 class="serif-display" style="font-size: 1.4rem; margin-top: 3px;">${t.name}</h3>
                    </div>
                    ${renderRoomPlanSVG(t.planShape)}
                  </div>
                  <p style="font-size: 0.82rem; color: var(--ink-muted); margin-top: 8px;">${t.amenities}</p>
                </div>

                <div>
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
                    <span class="pill-lime">${formatINR(t.basePrice)} / night</span>
                    <span class="eyebrow" style="color: var(--ink-muted);">${roomsOfType.length} Room${roomsOfType.length === 1 ? '' : 's'}</span>
                  </div>
                  <div class="room-tags-row">${tags}</div>
                </div>
              </article>
            `;
          })
          .join('');
      }

      /* ----------------------------------------------------------------------
         10. HOTEL MODALS (CELL ACTION, NEW BOOKING, BOOKING FOLIO)
         ---------------------------------------------------------------------- */
      function openHotelModal(title, html) {
        document.getElementById('hotelModalTitle').textContent = title;
        document.getElementById('hotelModalBody').innerHTML = html;
        const bd = document.getElementById('hotelModalBackdrop');
        bd.classList.add('open');
        bd.setAttribute('aria-hidden', 'false');
      }

      function closeHotelModal() {
        const bd = document.getElementById('hotelModalBackdrop');
        bd.classList.remove('open');
        bd.setAttribute('aria-hidden', 'true');
      }

      function openCellActionModal(roomId, dateStr) {
        const room = getRoomById(roomId);
        if (!room) return;
        const rType = getRoomTypeById(room.typeId);
        const pInfo = getRoomDatePrice(room, dateStr);

        openHotelModal(
          `Room ${room.number} (${rType.name}) · ${formatShortDate(dateStr)}`,
          `
          <div style="display: flex; gap: 8px;">
            <button type="button" class="btn-primary" style="flex: 1;" id="cellBookTabBtn">Create Booking</button>
            <button type="button" class="btn-lime" style="flex: 1;" id="cellPriceTabBtn">Set Per-Date Price</button>
          </div>
          <div id="cellActionContent"></div>
        `
        );

        const showPriceForm = () => {
          document.getElementById('cellActionContent').innerHTML = `
            <form class="form-stack" id="singleDatePriceForm">
              <p style="font-size: 0.84rem; color: var(--ink-muted);">
                Base rate for ${rType.name} is ${formatINR(rType.basePrice)}. Set a custom rate for <strong>${formatDayName(dateStr)}, ${formatShortDate(dateStr)}</strong>:
              </p>
              <div>
                <label class="label-upper" for="sdpVal">Custom Nightly Rate ₹</label>
                <input type="number" id="sdpVal" class="input-field" min="500" step="100" value="${pInfo.price}" required />
              </div>
              <div style="display: flex; gap: 8px;">
                <button type="submit" class="btn-lime" style="flex: 1;">Save Date Rate</button>
                ${pInfo.isOverride ? `<button type="button" class="btn-outline" id="sdpResetBtn">Reset to Base</button>` : ''}
              </div>
            </form>
          `;
          document.getElementById('singleDatePriceForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const val = Number(document.getElementById('sdpVal').value);
            state.hotel.datePrices[`${roomId}_${dateStr}`] = val;
            saveState();
            closeHotelModal();
            renderHotelDashboard();
            showToast(`Updated Room ${room.number} on ${formatShortDate(dateStr)} to ${formatINR(val)}.`);
          });
          const rst = document.getElementById('sdpResetBtn');
          if (rst) {
            rst.addEventListener('click', () => {
              delete state.hotel.datePrices[`${roomId}_${dateStr}`];
              saveState();
              closeHotelModal();
              renderHotelDashboard();
              showToast(`Reset Room ${room.number} on ${formatShortDate(dateStr)} to base rate.`);
            });
          }
        };

        document.getElementById('cellBookTabBtn').addEventListener('click', () => openNewBookingModal(roomId, dateStr));
        document.getElementById('cellPriceTabBtn').addEventListener('click', showPriceForm);
        showPriceForm();
      }

      function openNewBookingModal(preRoomId = null, preCheckIn = null, preSource = 'Direct') {
        if (state.hotel.rooms.length === 0) {
          showToast('Add a room first.');
          return;
        }
        const defRoom = preRoomId || state.hotel.rooms[0].id;
        const defIn = preCheckIn || state.hotel.weekStart;
        const defOut = addDays(defIn, 2);

        const roomOpts = state.hotel.rooms
          .map(
            (r) =>
              `<option value="${r.id}" ${r.id === defRoom ? 'selected' : ''}>Room ${r.number} — ${getRoomTypeById(r.typeId).name}</option>`
          )
          .join('');

        openHotelModal(
          'New Room Booking',
          `
          <form class="form-stack" id="newBookingForm" style="margin-top: 0;">
            <div>
              <label class="label-upper" for="nbRoom">Room</label>
              <select id="nbRoom" class="select-field" required>${roomOpts}</select>
            </div>
            <div class="form-row-2">
              <div>
                <label class="label-upper" for="nbIn">Check-in</label>
                <input type="date" id="nbIn" class="input-field" value="${defIn}" required />
              </div>
              <div>
                <label class="label-upper" for="nbOut">Check-out</label>
                <input type="date" id="nbOut" class="input-field" value="${defOut}" required />
              </div>
            </div>
            <div class="form-row-2">
              <div>
                <label class="label-upper" for="nbGuest">Guest Name</label>
                <input type="text" id="nbGuest" class="input-field" placeholder="e.g. Siddharth Kapoor" required />
              </div>
              <div>
                <label class="label-upper" for="nbStatus">Initial Status</label>
                <select id="nbStatus" class="select-field">
                  <option value="Booked">Booked</option>
                  <option value="Checked-In">Checked-In</option>
                </select>
              </div>
            </div>
            <div class="form-row-2">
              <div>
                <label class="label-upper" for="nbSource">Booking Source</label>
                <select id="nbSource" class="select-field">
                  <option value="Direct" ${preSource === 'Direct' ? 'selected' : ''}>Direct</option>
                  <option value="Booking.com" ${preSource === 'Booking.com' ? 'selected' : ''}>Booking.com</option>
                  <option value="Walk-in" ${preSource === 'Walk-in' ? 'selected' : ''}>Walk-in</option>
                  <option value="Corporate" ${preSource === 'Corporate' ? 'selected' : ''}>Corporate</option>
                </select>
              </div>
              <div>
                <label class="label-upper" for="nbPaymentMethod">Payment Gateway</label>
                <select id="nbPaymentMethod" class="select-field">
                  <option value="Demo gateway">Secure Demo Gateway</option>
                  <option value="Razorpay">Razorpay</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Pay at Hotel">Pay at Hotel</option>
                </select>
              </div>
            </div>
            <div>
              <label class="label-upper" for="nbPaymentStatus">Payment Status</label>
              <select id="nbPaymentStatus" class="select-field">
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Refunded">Refunded</option>
              </select>
            </div>
            <div id="nbPreview" class="summary-box"></div>
            <div id="nbError" class="inline-error" style="display: none;"></div>
            <button type="submit" class="btn-primary" style="width: 100%;">Confirm Booking</button>
          </form>
        `
        );

        const updatePreview = () => {
          const r = getRoomById(document.getElementById('nbRoom').value);
          const ci = document.getElementById('nbIn').value;
          const co = document.getElementById('nbOut').value;
          const box = document.getElementById('nbPreview');
          if (!r || !ci || !co || co <= ci) {
            box.innerHTML = `<span style="font-size: 0.82rem;">Select a valid check-out date after check-in.</span>`;
            return;
          }
          const calc = calculateStayCost(r, ci, co);
          box.innerHTML = `
            <div class="summary-line">
              <span>${calc.nightsCount} Night${calc.nightsCount > 1 ? 's' : ''} Total</span>
              <span class="pill-lime">${formatINR(calc.total)}</span>
            </div>
          `;
        };
        ['nbRoom', 'nbIn', 'nbOut'].forEach((id) => document.getElementById(id).addEventListener('change', updatePreview));
        updatePreview();

        document.getElementById('newBookingForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const errEl = document.getElementById('nbError');
          errEl.style.display = 'none';

          const roomId = document.getElementById('nbRoom').value;
          const checkIn = document.getElementById('nbIn').value;
          const checkOut = document.getElementById('nbOut').value;
          const guestName = document.getElementById('nbGuest').value.trim();
          const status = document.getElementById('nbStatus').value;
          const source = document.getElementById('nbSource').value;
          const paymentMethod = document.getElementById('nbPaymentMethod').value;
          const paymentStatus = document.getElementById('nbPaymentStatus').value;

          if (checkOut <= checkIn) {
            errEl.textContent = 'Check-out date must be after check-in date.';
            errEl.style.display = 'block';
            return;
          }

          const conflict = hasBookingConflict(roomId, checkIn, checkOut);
          if (conflict) {
            errEl.textContent = `Double-booking prevented: Room is already reserved on ${formatShortDate(conflict)}.`;
            errEl.style.display = 'block';
            return;
          }

          const newBk = {
            id: 'BK-' + Math.floor(600 + Math.random() * 399),
            roomId,
            guestName,
            phone: '9800000000',
            checkIn,
            checkOut,
            status,
            source,
            paymentMethod,
            paymentStatus,
              paymentRef: paymentStatus === 'Paid' ? 'PAY-' + Math.floor(100000 + Math.random() * 899999) : ''
          };
          ensureGSTInvoice(newBk);

          state.hotel.bookings.push(newBk);
          saveState();
          closeHotelModal();
          renderHotelDashboard();
          showToast(`Booking ${newBk.id} created for ${guestName} (${status}).`);
        });
      }

      function openGSTInvoiceModal(bookingId) {
        const bk = state.hotel.bookings.find((b) => b.id === bookingId);
        if (!bk) return;
        const invoice = ensureGSTInvoice(bk);
        const room = getRoomById(bk.roomId);
        const rType = room ? getRoomTypeById(room.typeId) : { name: 'Room' };
        const stay = room ? calculateStayCost(room, bk.checkIn, bk.checkOut) : { nightsCount: 0, total: 0, breakdown: [] };
        const roomGST = splitInclusiveGST(stay.total, 18);
        const orders = getOrdersForBooking(bk.id);

        const invoiceItems = [{ description: `Accommodation - ${rType.name} (${stay.nightsCount} night${stay.nightsCount === 1 ? '' : 's'})`, quantity: stay.nightsCount, gross: stay.total, gstRate: 18 }];
        let storeGross = 0;
        let storeTaxable = 0;
        let storeTax = 0;
        orders.forEach((order) => {
          order.items.forEach((item) => {
            const gross = item.price * item.qty;
            const rate = item.gstRate || 5;
            const split = splitInclusiveGST(gross, rate);
            storeGross += gross;
            storeTaxable += split.taxable;
            storeTax += split.tax;
            invoiceItems.push({ description: item.name, quantity: item.qty, gross, gstRate: rate });
          });
        });

        const grandTotal = roundMoney(stay.total + storeGross);
        const taxableTotal = roundMoney(roomGST.taxable + storeTaxable);
        const taxTotal = roundMoney(roomGST.tax + storeTax);

        const invoiceHTML = `
          <div id="gstInvoicePrint" style="background: white; color: #242b68; padding: 18px; border: 1px solid #242b68;">
            <div style="display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap;">
              <div><div class="serif-display" style="font-size: 1.7rem;">PERVENCHE HOTEL</div><div style="font-size: 0.78rem;">Karnataka, India · GSTIN ${invoice.gstin}</div></div>
              <div style="text-align: right;"><strong>Tax Invoice</strong><br /><span style="font-size: 0.78rem;">Invoice: ${invoice.number}<br />Date: ${formatShortDate(invoice.date)}<br />Place of Supply: ${invoice.placeOfSupply}</span></div>
            </div>
            <hr style="margin: 14px 0; border: 0; border-top: 1px solid #242b68;" />
            <div style="font-size: 0.82rem;"><strong>Guest:</strong> ${bk.guestName}<br /><strong>Room:</strong> ${room ? room.number : ''} · ${rType.name}<br /><strong>Stay:</strong> ${formatShortDate(bk.checkIn)} to ${formatShortDate(bk.checkOut)}</div>
            <table style="width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 0.78rem;"><thead><tr><th style="text-align:left; border-bottom:1px solid #242b68; padding:6px 4px;">Description</th><th style="border-bottom:1px solid #242b68; padding:6px 4px;">Qty</th><th style="text-align:right; border-bottom:1px solid #242b68; padding:6px 4px;">Gross</th><th style="text-align:right; border-bottom:1px solid #242b68; padding:6px 4px;">GST</th></tr></thead>
              <tbody>${invoiceItems.map((item) => `<tr><td style="padding:7px 4px; border-bottom:1px solid #ddd;">${item.description}</td><td style="text-align:center; border-bottom:1px solid #ddd;">${item.quantity}</td><td style="text-align:right; border-bottom:1px solid #ddd;">${formatINR(item.gross)}</td><td style="text-align:right; border-bottom:1px solid #ddd;">${item.gstRate}%</td></tr>`).join('')}</tbody>
            </table>
            <div style="margin-left:auto; max-width:330px; margin-top:12px; font-size:0.82rem;"><div class="summary-line"><span>Taxable Value</span><strong>${formatINR(taxableTotal)}</strong></div><div class="summary-line"><span>CGST</span><span>${formatINR(roundMoney(roomGST.cgst + storeTax / 2))}</span></div><div class="summary-line"><span>SGST</span><span>${formatINR(roundMoney(roomGST.sgst + storeTax / 2))}</span></div><div class="summary-line total"><span>Grand Total</span><strong>${formatINR(grandTotal)}</strong></div></div>
            <div style="font-size:0.68rem; margin-top:16px; color:#5a6085;">Demo invoice: GST rates and GSTIN are illustrative and must be confirmed by a tax professional before commercial use.</div>
          </div>
          <div style="display:flex; gap:8px; margin-top:12px;"><button type="button" class="btn-primary" id="downloadGSTInvoiceBtn" style="flex:1;">Download Invoice</button><button type="button" class="btn-lime" id="printGSTInvoiceBtn" style="flex:1;">Print Invoice</button></div>
        `;

        openHotelModal(`GST Invoice ${invoice.number}`, invoiceHTML);
        document.getElementById('downloadGSTInvoiceBtn').addEventListener('click', () => {
          const blob = new Blob([`<!doctype html><html><head><title>${invoice.number}</title></head><body>${document.getElementById('gstInvoicePrint').outerHTML}</body></html>`], { type: 'text/html' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${invoice.number}.html`;
          link.click();
          URL.revokeObjectURL(url);
        });
        document.getElementById('printGSTInvoiceBtn').addEventListener('click', () => {
          const printWindow = window.open('', '_blank');
          if (!printWindow) return;
          printWindow.document.write(`<!doctype html><html><head><title>${invoice.number}</title></head><body>${document.getElementById('gstInvoicePrint').outerHTML}</body></html>`);
          printWindow.document.close();
          printWindow.focus();
          printWindow.print();
        });
      }

      function openBookingDetailModal(bookingId) {
        const bk = state.hotel.bookings.find((b) => b.id === bookingId);
        if (!bk) return;
        const room = getRoomById(bk.roomId);
        const rType = room ? getRoomTypeById(room.typeId) : { name: '' };
        const stay = room ? calculateStayCost(room, bk.checkIn, bk.checkOut) : { nightsCount: 0, total: 0, breakdown: [] };
        const orders = getOrdersForBooking(bk.id);
        const storeTotal = orders.reduce((s, o) => s + o.total, 0);
        const grandFolio = stay.total + storeTotal;

        const ordersHTML =
          orders.length === 0
            ? `<div style="font-size: 0.8rem; color: var(--ink-muted);">No storefront orders charged to this room yet.</div>`
            : orders
                .map(
                  (o) => `
              <div class="summary-line" style="font-size: 0.8rem;">
                <span><strong>${o.id}</strong>: ${o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</span>
                <span>${formatINR(o.total)}</span>
              </div>
            `
                )
                .join('');

        openHotelModal(
          `Booking ${bk.id} · Room ${room ? room.number : ''}`,
          `
          <div class="summary-box">
            <div class="summary-line"><span>Guest</span><strong>${bk.guestName}</strong></div>
            <div class="summary-line"><span>Room &amp; Type</span><strong>Room ${room ? room.number : ''} · ${rType.name}</strong></div>
            <div class="summary-line"><span>Stay Dates</span><span>${formatShortDate(bk.checkIn)} → ${formatShortDate(bk.checkOut)} (${stay.nightsCount} nights)</span></div>
            <div class="summary-line"><span>Current Status</span><span class="pill-pink">${bk.status}</span></div>
            <div class="summary-line"><span>Booking Source</span><strong>${bk.source || 'Direct'}</strong></div>
            <div class="summary-line"><span>Payment</span><strong>${bk.paymentMethod || 'Room Folio'} · ${bk.paymentStatus || 'Pending'}</strong></div>
            ${bk.paymentRef ? `<div class="summary-line"><span>Payment Reference</span><strong>${bk.paymentRef}</strong></div>` : ''}
          </div>

          <div class="summary-box">
            <span class="eyebrow" style="color: var(--ink-muted);">Itemized Room Folio</span>
            <div class="summary-line"><span>Room Charges (${stay.nightsCount} nights)</span><span>${formatINR(stay.total)}</span></div>
            <div style="font-size: 0.74rem; color: var(--ink-muted);">
              ${stay.breakdown.map((n) => `${formatShortDate(n.date)}: ${formatINR(n.price)}${n.isOverride ? '*' : ''}`).join(' · ')}
            </div>
            <div style="border-top: var(--hairline-soft); padding-top: 8px; margin-top: 4px;">
              <span class="eyebrow" style="color: var(--ink-muted); display: block; margin-bottom: 4px;">Storefront Room Purchases</span>
              ${ordersHTML}
            </div>
            <div class="summary-line total">
              <span>Grand Folio Total</span>
              <span class="pill-lime">${formatINR(grandFolio)}</span>
            </div>
          </div>

          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            <button type="button" class="btn-outline" style="flex: 1;" id="btnViewGSTInvoice">View GST Invoice</button>
            ${bk.status !== 'Checked-In' ? `<button type="button" class="btn-lime" style="flex: 1;" id="btnCheckInGuest">Check In Guest</button>` : ''}
            ${bk.status === 'Checked-In' ? `<button type="button" class="btn-primary" style="flex: 1;" id="btnCheckOutGuest">Check Out Guest</button>` : ''}
            <button type="button" class="btn-outline" id="btnCancelBooking">Cancel Booking</button>
          </div>
        `
        );

        document.getElementById('btnViewGSTInvoice').addEventListener('click', () => openGSTInvoiceModal(bookingId));

        const ciBtn = document.getElementById('btnCheckInGuest');
        if (ciBtn) {
          ciBtn.addEventListener('click', () => {
            bk.status = 'Checked-In';
            saveState();
            closeHotelModal();
            renderHotelDashboard();
            updateHeaderUI();
            showToast(`${bk.guestName} (Room ${room ? room.number : ''}) is now Checked-In.`);
          });
        }

        const coBtn = document.getElementById('btnCheckOutGuest');
        if (coBtn) {
          coBtn.addEventListener('click', () => {
            bk.status = 'Checked-Out';
            if (state.activeGuestBookingId === bk.id) {
              state.activeGuestBookingId = null;
              state.store.cart = {};
            }
            saveState();
            closeHotelModal();
            renderHotelDashboard();
            updateHeaderUI();
            showToast(`${bk.guestName} checked out — storefront access revoked.`);
          });
        }

        document.getElementById('btnCancelBooking').addEventListener('click', () => {
          if (state.activeGuestBookingId === bk.id) {
            state.activeGuestBookingId = null;
            state.store.cart = {};
          }
          state.hotel.bookings = state.hotel.bookings.filter((b) => b.id !== bk.id);
          saveState();
          closeHotelModal();
          renderHotelDashboard();
          updateHeaderUI();
          showToast(`Booking ${bk.id} cancelled.`);
        });
      }

      /* ----------------------------------------------------------------------
         11. EVENT WIRING
         ---------------------------------------------------------------------- */
      function bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
          btn.addEventListener('click', () => setActiveModule(btn.dataset.module));
        });
        document.getElementById('brandHomeBtn').addEventListener('click', () => setActiveModule('storefront'));
        document.getElementById('navGuestBadge').addEventListener('click', () => setActiveModule('storefront'));
        document.querySelectorAll('[data-mobile-module]').forEach((btn) => {
          btn.addEventListener('click', () => setActiveModule(btn.dataset.mobileModule));
        });

        // Menu Overlay
        document.getElementById('openMenuBtn').addEventListener('click', () => toggleMenuOverlay(true));
        document.getElementById('closeMenuBtn').addEventListener('click', () => toggleMenuOverlay(false));
        document.querySelectorAll('[data-menu-module]').forEach((btn) => {
          btn.addEventListener('click', () => {
            toggleMenuOverlay(false);
            setActiveModule(btn.dataset.menuModule);
          });
        });

        document.getElementById('resetDemoBtn').addEventListener('click', () => {
          localStorage.removeItem(STORAGE_KEY);
          state = createSeedState();
          gateErrorMsg = '';
          lastReceipt = null;
          saveState();
          toggleMenuOverlay(false);
          setActiveModule(state.activeModule);
          showToast('Demo data reset to initial state.');
        });

        // Cart Drawer
        document.getElementById('openCartBtn').addEventListener('click', openCartDrawer);
        document.getElementById('closeCartBtn').addEventListener('click', closeCartDrawer);
        document.getElementById('cartDrawerBackdrop').addEventListener('click', (e) => {
          if (e.target.id === 'cartDrawerBackdrop') closeCartDrawer();
        });

        // Hotel Modal
        document.getElementById('closeHotelModalBtn').addEventListener('click', closeHotelModal);
        document.getElementById('hotelModalBackdrop').addEventListener('click', (e) => {
          if (e.target.id === 'hotelModalBackdrop') closeHotelModal();
        });

        // Storefront Categories & Search
        document.getElementById('storeCategoryBar').addEventListener('click', (e) => {
          const btn = e.target.closest('[data-store-cat]');
          if (!btn) return;
          state.store.selectedCategory = btn.dataset.storeCat;
          saveState();
          renderStoreCategoryBar();
          renderProductGrid();
        });

        const searchIn = document.getElementById('storeSearchInput');
        searchIn.value = state.store.searchQuery;
        searchIn.addEventListener('input', () => {
          state.store.searchQuery = searchIn.value;
          saveState();
          renderProductGrid();
        });
        document.getElementById('storeSearchForm').addEventListener('submit', (e) => {
          e.preventDefault();
          state.store.searchQuery = searchIn.value;
          saveState();
          renderProductGrid();
        });

        // Delegated Cart Steppers
        document.body.addEventListener('click', (e) => {
          const add = e.target.closest('[data-cart-add]');
          if (add) return updateCartQty(add.dataset.cartAdd, 1);

          const inc = e.target.closest('[data-cart-inc]');
          if (inc) return updateCartQty(inc.dataset.cartInc, 1);

          const dec = e.target.closest('[data-cart-dec]');
          if (dec) return updateCartQty(dec.dataset.cartDec, -1);

          const rem = e.target.closest('[data-cart-remove]');
          if (rem) {
            delete state.store.cart[rem.dataset.cartRemove];
            saveState();
            renderStorefront();
            renderCartDrawer();
          }
        });

        // Hotel Week Nav & New Booking
        document.getElementById('prevWeekBtn').addEventListener('click', () => {
          state.hotel.weekStart = addDays(state.hotel.weekStart, -7);
          saveState();
          renderHotelDashboard();
        });
        document.getElementById('thisWeekBtn').addEventListener('click', () => {
          state.hotel.weekStart = getMondayOfWeek(new Date());
          saveState();
          renderHotelDashboard();
        });
        document.getElementById('nextWeekBtn').addEventListener('click', () => {
          state.hotel.weekStart = addDays(state.hotel.weekStart, 7);
          saveState();
          renderHotelDashboard();
        });
        document.getElementById('openNewBookingBtn').addEventListener('click', () => openNewBookingModal());

        // Calendar Room Type Filters
        document.getElementById('calendarRoomTypeFilters').addEventListener('click', (e) => {
          const btn = e.target.closest('[data-cal-type]');
          if (!btn) return;
          state.hotel.calendarTypeFilter = btn.dataset.calType;
          saveState();
          renderHotelDashboard();
        });

        // Calendar Cell Clicks
        document.getElementById('hotelCalendarTable').addEventListener('click', (e) => {
          const bkCell = e.target.closest('[data-view-booking]');
          if (bkCell) return openBookingDetailModal(bkCell.dataset.viewBooking);

          const avCell = e.target.closest('[data-avail-room]');
          if (avCell) return openCellActionModal(avCell.dataset.availRoom, avCell.dataset.availDate);
        });

        // Hotel Purchases Search & View Toggle
        const hpSearch = document.getElementById('hotelPurchasesSearchInput');
        hpSearch.value = state.hotel.purchasesSearch;
        hpSearch.addEventListener('input', () => {
          state.hotel.purchasesSearch = hpSearch.value;
          saveState();
          renderHotelPurchasesLedger();
        });
        document.getElementById('hotelPurchasesSearchForm').addEventListener('submit', (e) => e.preventDefault());
        document.getElementById('toggleItemizedBtn').addEventListener('click', () => {
          state.hotel.purchasesView = 'itemized';
          saveState();
          renderHotelPurchasesLedger();
        });
        document.getElementById('toggleSummaryBtn').addEventListener('click', () => {
          state.hotel.purchasesView = 'summary';
          saveState();
          renderHotelPurchasesLedger();
        });

        // Add New Room Type Form
        document.getElementById('addRoomTypeForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const errEl = document.getElementById('rtError');
          errEl.style.display = 'none';

          const name = document.getElementById('rtName').value.trim();
          const basePrice = Number(document.getElementById('rtPrice').value);
          const maxGuests = Number(document.getElementById('rtGuests').value);
          const area = Number(document.getElementById('rtArea').value);
          const amenities = document.getElementById('rtAmenities').value.trim();

          if (state.hotel.roomTypes.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
            errEl.textContent = `Room type "${name}" already exists.`;
            errEl.style.display = 'block';
            return;
          }

          state.hotel.roomTypes.push({
            id: 'rt-' + Date.now(),
            name,
            basePrice,
            maxGuests,
            area,
            amenities,
            planShape: 'suite'
          });
          saveState();
          e.target.reset();
          document.getElementById('rtGuests').value = 2;
          renderHotelDashboard();
          showToast(`Added room type "${name}".`);
        });

        // Add New Room Form
        document.getElementById('addRoomForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const errEl = document.getElementById('rmError');
          errEl.style.display = 'none';

          const number = document.getElementById('rmNumber').value.trim();
          const floor = document.getElementById('rmFloor').value.trim();
          const typeId = document.getElementById('rmTypeSelect').value;

          if (state.hotel.rooms.some((r) => r.number.toLowerCase() === number.toLowerCase())) {
            errEl.textContent = `Room ${number} already exists.`;
            errEl.style.display = 'block';
            return;
          }

          state.hotel.rooms.push({
            id: 'rm-' + Date.now(),
            number,
            floor,
            typeId
          });
          saveState();
          e.target.reset();
          renderHotelDashboard();
          showToast(`Added Room ${number} to ${getRoomTypeById(typeId).name}.`);
        });

        // Bulk Per-Date Pricing Form
        document.getElementById('bulkPricingForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const errEl = document.getElementById('bpError');
          errEl.style.display = 'none';

          const target = document.getElementById('bpTarget').value;
          const fromDate = document.getElementById('bpFrom').value;
          const toDate = document.getElementById('bpTo').value;
          const price = Number(document.getElementById('bpPrice').value);

          if (toDate < fromDate) {
            errEl.textContent = 'To Date must be on or after From Date.';
            errEl.style.display = 'block';
            return;
          }

          const targetRooms = target.startsWith('type:')
            ? state.hotel.rooms.filter((r) => r.typeId === target.replace('type:', ''))
            : state.hotel.rooms.filter((r) => r.id === target.replace('room:', ''));

          const dates = getDatesBetween(fromDate, addDays(toDate, 1));
          targetRooms.forEach((r) => {
            dates.forEach((d) => {
              state.hotel.datePrices[`${r.id}_${d}`] = price;
            });
          });

          saveState();
          renderHotelDashboard();
          showToast(`Applied ${formatINR(price)} across ${targetRooms.length} room(s) for ${dates.length} date(s).`);
        });

        document.getElementById('bpResetBaseBtn').addEventListener('click', () => {
          const target = document.getElementById('bpTarget').value;
          const fromDate = document.getElementById('bpFrom').value;
          const toDate = document.getElementById('bpTo').value;
          if (!fromDate || !toDate || toDate < fromDate) return;

          const targetRooms = target.startsWith('type:')
            ? state.hotel.rooms.filter((r) => r.typeId === target.replace('type:', ''))
            : state.hotel.rooms.filter((r) => r.id === target.replace('room:', ''));

          const dates = getDatesBetween(fromDate, addDays(toDate, 1));
          targetRooms.forEach((r) => {
            dates.forEach((d) => {
              delete state.hotel.datePrices[`${r.id}_${d}`];
            });
          });

          saveState();
          renderHotelDashboard();
          showToast(`Reset custom rates to base for ${targetRooms.length} room(s).`);
        });
      }

      /* ----------------------------------------------------------------------
         12. BOOTSTRAP
         ---------------------------------------------------------------------- */
      function updateLiveDeliveryTimers() {
        document.querySelectorAll('[data-live-delivery][data-delivery-eta]').forEach((el) => {
          const remainingMs = Number(el.dataset.deliveryEta) - Date.now();
          if (remainingMs <= 0) {
            el.innerHTML = '<strong>Delivered</strong> · Arrived within 5 minutes';
            const order = state.store.orders.find((item) => item.id === el.dataset.liveDelivery);
            if (order) order.deliveryStatus = 'Delivered';
            return;
          }
          const remainingSeconds = Math.ceil(remainingMs / 1000);
          const minutes = Math.floor(remainingSeconds / 60);
          const seconds = remainingSeconds % 60;
          el.innerHTML = `<strong>Out for delivery</strong> · ETA ${minutes}:${String(seconds).padStart(2, '0')}`;
        });
      }

      bindEvents();
      setActiveModule(state.activeModule || 'storefront');
      updateLiveDeliveryTimers();
      window.setInterval(updateLiveDeliveryTimers, 1000);
    })();
