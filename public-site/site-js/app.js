// NOHADA TRADING PLC — Public Customer Website SPA
// Pure customer-facing website: Home, About, Services, Track, Contact, Reserve
// NO ERP or Staff Login code inside public-site/

(function () {
  const D = window.NOHADA_DATA;
  const API = window.NOHADA_API;

  const state = {
    locale: localStorage.getItem('nohada_site_lang') || 'en',
    view: detectInitialView(),
    mobileMenuOpen: false,
    openFaqs: new Set(['faq-1', 'faq-2']),
    chatOpen: false,
    // Reserve wizard state
    bookStep: 1,
    bookForm: { fullName: '', companyName: '', phone: '', address: '' },
    bookDocs: {},
    bookSubmitting: false,
    bookSubmitted: false,
    // Track state
    trackQuery: '',
    trackCarrier: 'auto',
    trackResult: D.quickTracks[0],
    trackNotFound: false,
    trackLoading: false,
    // Contact form state
    contactSent: false
  };

  function detectInitialView() {
    const p = (window.location.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
    if (p === '/about') return 'about';
    if (p === '/services') return 'services';
    if (p === '/track') return 'track';
    if (p === '/contact') return 'contact';
    if (p === '/reserve' || p === '/book') return 'book';
    return 'home';
  }

  function viewToPath(view) {
    if (view === 'book') return '/reserve';
    if (view === 'home') return '/';
    return '/' + view;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function t(am, en) {
    return state.locale === 'am' ? am : en;
  }

  function showToast(message, type = 'info') {
    const existing = document.getElementById('nhToast');
    if (existing) existing.remove();
    const color =
      type === 'success' ? 'text-emerald-400' :
      type === 'error' ? 'text-red-400' :
      type === 'warning' ? 'text-amber-400' : 'text-sky-400';
    const icon =
      type === 'success' ? 'check-circle-2' :
      type === 'error' ? 'alert-circle' :
      type === 'warning' ? 'alert-triangle' : 'info';

    const el = document.createElement('div');
    el.id = 'nhToast';
    el.className = 'fixed bottom-6 right-4 sm:right-8 z-50 max-w-sm nh-toast-animate';
    el.innerHTML = `
      <div class="flex items-center gap-3 px-4 py-3 bg-[#0F2C59] text-white rounded-xl shadow-2xl border border-[#E5A93C]/50">
        <i data-lucide="${icon}" class="w-5 h-5 ${color} shrink-0"></i>
        <p class="text-sm font-semibold">${esc(message)}</p>
      </div>`;
    document.body.appendChild(el);
    if (window.lucide) window.lucide.createIcons();
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3500);
  }

  function navigate(view) {
    state.view = view;
    state.mobileMenuOpen = false;
    const targetPath = viewToPath(view);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ view }, '', targetPath);
    }
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleLocale() {
    state.locale = state.locale === 'am' ? 'en' : 'am';
    localStorage.setItem('nohada_site_lang', state.locale);
    document.documentElement.lang = state.locale;
    render();
  }

  function renderHeader() {
    const c = D.company;
    const navButtons = D.nav.map(item => {
      const active = state.view === item.id;
      return `
        <button type="button" data-nav="${item.id}"
          class="px-5 py-2 rounded-full text-xs xl:text-sm font-bold whitespace-nowrap transition-all duration-200 ${
            active
              ? 'bg-[#0F2C59] text-white shadow-sm'
              : 'text-[#0F2C59] hover:text-[#1D4ED8] hover:bg-blue-50/70'
          }">
          ${esc(t(item.labelAm, item.labelEn))}
        </button>`;
    }).join('');

    return `
      <header class="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-sm text-[#0F2C59]">
        <!-- Top Info Bar -->
        <div class="hidden lg:block bg-[#1D3575] text-white text-xs py-2 px-6">
          <div class="max-w-7xl mx-auto flex justify-between items-center font-medium">
            <div class="flex items-center gap-5 text-slate-100">
              <span class="flex items-center gap-1.5">
                <i data-lucide="map-pin" class="w-3.5 h-3.5 text-[#E5A93C]"></i>
                <span>${esc(t(c.addressAm, c.addressEn))}</span>
              </span>
              <span class="text-white/30">|</span>
              <a href="tel:${c.phoneMainRaw}" class="flex items-center gap-1.5 font-mono font-semibold hover:text-[#E5A93C] transition-colors">
                <i data-lucide="phone" class="w-3.5 h-3.5 text-[#E5A93C]"></i>
                <span>${esc(c.phone1)} / ${esc(c.phone2)}</span>
              </a>
              <span class="text-white/30">|</span>
              <a href="mailto:${c.email}" class="flex items-center gap-1.5 hover:text-[#E5A93C] transition-colors">
                <i data-lucide="mail" class="w-3.5 h-3.5 text-[#E5A93C]"></i>
                <span>${esc(c.email)}</span>
              </a>
            </div>
            <div class="flex items-center gap-4 text-white">
              <a href="${c.telegramUrl}" target="_blank" rel="noreferrer" aria-label="Telegram" class="hover:text-[#E5A93C] transition-colors">
                <i data-lucide="send" class="w-3.5 h-3.5"></i>
              </a>
              <a href="tel:${c.phoneMainRaw}" aria-label="Phone" class="hover:text-[#E5A93C] transition-colors">
                <i data-lucide="phone" class="w-3.5 h-3.5"></i>
              </a>
              <a href="mailto:${c.email}" aria-label="Email" class="hover:text-[#E5A93C] transition-colors">
                <i data-lucide="mail" class="w-3.5 h-3.5"></i>
              </a>
            </div>
          </div>
        </div>

        <!-- Main Nav Row -->
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          <button type="button" data-nav="home" class="flex items-center gap-3 text-left group shrink-0">
            <div class="w-11 h-11 rounded-xl bg-[#0F2C59] flex items-center justify-center p-1 shadow-sm border-2 border-[#E5A93C] group-hover:border-[#1D4ED8] transition-colors overflow-hidden">
              <img src="/nohada-logo.png" alt="${esc(c.nameEn)}" class="w-full h-full object-contain rounded-lg" />
            </div>
            <div>
              <div class="font-black text-base sm:text-lg tracking-tight leading-none text-[#0F2C59] group-hover:text-[#1D4ED8] transition-colors whitespace-nowrap">
                ${esc(t(c.nameAm, c.nameEn))}
              </div>
              <div class="text-[10px] sm:text-[11px] font-bold tracking-wide mt-1 text-[#D97706] whitespace-nowrap">
                ${esc(t(c.sloganAm, c.sloganEn))}
              </div>
            </div>
          </button>

          <nav class="hidden lg:flex items-center bg-white border border-slate-200 rounded-full px-3 py-1.5 shadow-sm gap-1">
            ${navButtons}
          </nav>

          <div class="flex items-center gap-2.5 shrink-0">
            <button type="button" id="nhLangBtn"
              class="flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-200 hover:border-[#0F2C59] text-[#0F2C59] bg-white hover:bg-slate-50 text-xs font-extrabold whitespace-nowrap transition-all"
              title="Switch Language / ቋንቋ ይቀይሩ">
              <i data-lucide="globe" class="w-3.5 h-3.5 text-[#1D4ED8]"></i>
              <span>${t('ENGLISH', 'አማርኛ')}</span>
              <i data-lucide="chevron-down" class="w-3 h-3 text-slate-400"></i>
            </button>

            <button type="button" data-nav="book"
              class="hidden sm:inline-flex items-center justify-center h-11 px-7 bg-[#1D3575] hover:bg-[#0F2C59] text-white font-black text-xs tracking-wider uppercase whitespace-nowrap shadow-md transition-all active:scale-95 border-b-2 border-[#E5A93C] reserve-clip">
              ${esc(t('ቦታ ያስይዙ', 'RESERVE'))}
            </button>

            <button type="button" id="nhMobileMenuBtn" aria-label="Toggle menu"
              class="lg:hidden p-2 rounded-xl border border-slate-200 bg-white text-[#0F2C59] hover:border-[#0F2C59]">
              <i data-lucide="${state.mobileMenuOpen ? 'x' : 'menu'}" class="w-6 h-6"></i>
            </button>
          </div>
        </div>

        ${state.mobileMenuOpen ? `
          <div id="nhMobileBackdrop" class="lg:hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm">
            <div class="w-full bg-white shadow-2xl border-b-4 border-[#0F2C59] p-5 space-y-2" onclick="event.stopPropagation()">
              <div class="flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
                <div class="font-black text-sm text-[#0F2C59]">${esc(t(c.nameAm, c.nameEn))}</div>
                <button type="button" id="nhMobileCloseBtn" class="p-2 rounded-xl bg-slate-100 text-[#0F2C59]">
                  <i data-lucide="x" class="w-5 h-5"></i>
                </button>
              </div>
              ${D.nav.map(item => `
                <button type="button" data-nav="${item.id}"
                  class="w-full h-12 px-4 rounded-xl flex items-center justify-between text-sm font-extrabold border ${
                    state.view === item.id ? 'bg-[#0F2C59] text-white border-[#0F2C59]' : 'bg-white text-[#0F2C59] border-slate-200'
                  }">
                  <span>${esc(t(item.labelAm, item.labelEn))}</span>
                  <span class="text-[#E5A93C] text-lg">›</span>
                </button>
              `).join('')}
              <button type="button" data-nav="book"
                class="w-full h-12 mt-3 rounded-xl bg-[#0F2C59] text-white font-black text-sm flex items-center justify-center gap-2 border border-[#E5A93C]">
                <i data-lucide="file-text" class="w-4 h-4 text-[#E5A93C]"></i>
                <span>${esc(t('ቦታ ያስይዙ / ይዘዙ', 'RESERVE / BOOK SERVICE'))}</span>
              </button>
            </div>
          </div>
        ` : ''}
      </header>
    `;
  }

  function renderPartners() {
    const list = [...D.partners, ...D.partners];
    return `
      <section class="bg-white py-12 border-b border-slate-100 overflow-hidden">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-7 text-center">
          <span class="text-xs font-black uppercase tracking-widest text-[#0F2C59] bg-blue-50 px-3.5 py-1 rounded-full border border-blue-200 inline-block mb-2">
            ${esc(t('አጋሮቻችን', 'OUR PARTNERS'))}
          </span>
          <h2 class="text-2xl sm:text-3xl font-black text-[#0F2C59] tracking-tight">
            ${esc(t('የመርከብ፣ የወደብና የሎጂስቲክስ አጋሮቻችን', 'Shipping, Port & Global Logistics Partners'))}
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 font-medium mt-1.5">
            ${esc(t('ከቻይና እስከ ጅቡቲ ወደብ እና የኢትዮጵያ ደረቅ ወደቦች የሚሰሩ ታዋቂ አጋሮች', 'Connected ocean carriers and port terminals across China, Djibouti & Ethiopia'))}
          </p>
        </div>
        <div class="relative w-full overflow-hidden">
          <div class="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none"></div>
          <div class="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none"></div>
          <div class="animate-nh-marquee items-center gap-5 sm:gap-7 px-4">
            ${list.map(p => `
              <div class="flex items-center justify-center shrink-0 px-6 py-4 rounded-2xl bg-white border-2 border-slate-200/90 hover:border-[#E5A93C] hover:shadow-lg transition-all shadow-sm" title="${esc(t(p.nameAm, p.nameEn))}">
                <img src="${p.logo}" alt="${esc(t(p.nameAm, p.nameEn))}" class="h-14 sm:h-16 w-auto max-w-[220px] object-contain" loading="lazy" />
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderHome() {
    const coreSix = D.services.slice(0, 6);
    return `
      <!-- Hero Section (with real Nohada port video + overlay) -->
      <section class="relative overflow-hidden py-24 sm:py-32 border-b-4 border-[#E5A93C] bg-slate-900 text-white min-h-[75vh] flex items-center justify-center text-center">
        <div class="absolute inset-0 overflow-hidden pointer-events-none select-none z-0">
          <video autoplay loop muted playsinline preload="auto" poster="/nohada-hero.jpg" class="w-full h-full object-cover object-center scale-105">
            <source src="/ship vedio.mp4" type="video/mp4" />
          </video>
          <div class="absolute inset-0 bg-[#07152B]/55"></div>
        </div>
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full flex flex-col items-center">
          <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0F2C59]/80 backdrop-blur-md border-2 border-[#E5A93C] text-[#E5A93C] text-xs font-black uppercase tracking-widest mb-6 shadow-2xl">
            <i data-lucide="ship" class="w-4 h-4"></i>
            <span>NOHADA TRADING PLC · IMPORT &amp; EXPORT</span>
          </div>
          <h1 class="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-tight mb-3 drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
            ${esc(t('ኖሃዳ ትሬዲንግ', 'NOHADA TRADING'))}<br />${esc(t('ኃ/የተ/የግ/ማ', 'PLC'))}
          </h1>
          <p class="text-2xl sm:text-3xl md:text-4xl text-[#E5A93C] font-black tracking-wide mb-8 font-serif-brand drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]">
            ${esc(t(D.company.sloganAm, D.company.sloganEn))}
          </p>
          <div class="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
            <button type="button" data-nav="book"
              class="w-full sm:w-auto h-14 px-8 rounded-xl bg-[#E5A93C] hover:bg-[#D97706] text-[#0F2C59] font-black text-base shadow-2xl transition-all flex items-center justify-center gap-2 border-2 border-white">
              <i data-lucide="file-text" class="w-5 h-5"></i>
              <span>${esc(t('ቦታ ያስይዙ / አገልግሎት', 'Reserve / Book Service'))}</span>
            </button>
            <button type="button" data-nav="track"
              class="w-full sm:w-auto h-14 px-8 rounded-xl bg-[#0F2C59]/85 hover:bg-[#0F2C59] backdrop-blur-md text-white border-2 border-[#E5A93C] font-extrabold text-base shadow-xl transition-all flex items-center justify-center gap-2">
              <i data-lucide="search" class="w-5 h-5 text-[#E5A93C]"></i>
              <span>${esc(t('ጭነትዎን ይከታተሉ', 'Track Shipment'))}</span>
            </button>
          </div>
        </div>
      </section>

      <!-- Stats Bar -->
      <section class="bg-slate-50 border-b border-slate-200 py-8">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div class="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-2xl sm:text-3xl font-black text-[#0F2C59] font-mono">10+</div>
            <p class="text-xs text-slate-600 font-bold mt-1">${esc(t('ዓመት በዓለም አቀፍ ንግድና ሎጂስቲክስ', 'Years Trade Experience'))}</p>
          </div>
          <div class="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-2xl sm:text-3xl font-black text-[#0F2C59] font-mono">5,000+</div>
            <p class="text-xs text-slate-600 font-bold mt-1">${esc(t('የተለቀቁ ኮንቴይነሮችና ጭነቶች', 'Consignments Cleared'))}</p>
          </div>
          <div class="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-2xl sm:text-3xl font-black text-[#0F2C59] font-mono">5</div>
            <p class="text-xs text-slate-600 font-bold mt-1">${esc(t('የሚገለገሉባቸው ደረቅ ወደቦች', 'Ethiopia Dry Ports'))}</p>
          </div>
          <div class="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-2xl sm:text-3xl font-black text-[#D97706] font-mono">100%</div>
            <p class="text-xs text-slate-600 font-bold mt-1">${esc(t('ህጋዊ የ eCMS ሰነድ ታማኝነት', 'Customs Compliance'))}</p>
          </div>
        </div>
      </section>

      ${renderPartners()}

      <!-- Core Services Preview -->
      <section class="py-16 md:py-24 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-2xl mx-auto mb-12">
            <span class="text-[#D97706] text-xs sm:text-sm font-black uppercase tracking-widest">${esc(t('አገልግሎቶቻችን', 'Our Capabilities'))}</span>
            <h2 class="text-2xl sm:text-4xl font-black text-[#0F2C59] tracking-tight mt-2">${esc(t('የኖሃዳ ትሬዲንግ ዋና ዋና አገልግሎቶች', 'Nohada Trading Core Services'))}</h2>
            <p class="text-slate-600 text-sm sm:text-base mt-3 font-medium">
              ${esc(t('ከዓለም አቀፍ ግዢ እስከ ጉምሩክ ማስለቀቅና የሀገር ውስጥ ትራንስፖርት ድረስ የተሟላ አገልግሎት እንሰጣለን።', 'From global sourcing and ocean shipping to eCMS customs clearance and inland delivery.'))}
            </p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${coreSix.map(svc => `
              <div class="bg-white rounded-2xl p-6 border-2 border-slate-200 hover:border-[#0F2C59] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between">
                <div>
                  <div class="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#0F2C59] mb-4">
                    <i data-lucide="${svc.icon}" class="w-6 h-6"></i>
                  </div>
                  <h3 class="text-lg font-extrabold text-[#0F2C59] mb-2">${esc(t(svc.titleAm, svc.titleEn))}</h3>
                  <p class="text-slate-600 text-xs sm:text-sm leading-relaxed mb-4">${esc(t(svc.descAm, svc.descEn))}</p>
                </div>
                <div class="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <button type="button" data-nav="services" class="text-[#0F2C59] font-black text-xs hover:text-[#D97706] inline-flex items-center gap-1">
                    <span>${esc(t('ተጨማሪ ዝርዝር', 'View Details'))}</span>
                    <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                  </button>
                  <span class="text-xs font-mono font-bold text-slate-400">${svc.num}</span>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="mt-12 text-center">
            <button type="button" data-nav="services" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F2C59] text-white font-bold text-sm hover:bg-blue-900 transition-colors border border-[#E5A93C]">
              <span>${esc(t('ሁሉንም አገልግሎቶች ይመልከቱ', 'Explore All Services'))}</span>
              <i data-lucide="arrow-right" class="w-4 h-4 text-[#E5A93C]"></i>
            </button>
          </div>
        </div>
      </section>

      <!-- Client Reviews / Testimonials -->
      <section class="py-16 md:py-20 bg-[#F8FAFC] border-t border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-2xl mx-auto mb-12">
            <span class="text-xs font-black uppercase tracking-widest text-[#D97706] bg-[#FEF3C7] px-3.5 py-1 rounded-full border border-[#E5A93C] inline-block mb-2">
              ${esc(t('የደንበኞች አስተያየት', 'CLIENT REVIEWS'))}
            </span>
            <h2 class="text-2xl sm:text-4xl font-black text-[#0F2C59] tracking-tight">
              ${esc(t('ደንበኞቻችን ስለ እኛ ምን ይላሉ?', 'What Our Clients Say About Us'))}
            </h2>
            <p class="text-xs sm:text-sm text-slate-600 font-medium mt-2">
              ${esc(t('ከቻይና፣ ዱባይና ጅቡቲ ጋር አብረውን ከሚሰሩ አስመጪዎች የተሰጡ እውነተኛ አስተያየቶች', 'Trusted feedback from importers shipping across China, Dubai, Djibouti & Ethiopia'))}
            </p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${(D.reviews || []).map(rev => `
              <div class="bg-white rounded-3xl p-7 border-2 border-slate-200 hover:border-[#E5A93C] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between gap-5">
                <div class="space-y-4">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-1 text-[#E5A93C]">
                      ${'★'.repeat(rev.rating || 5)}
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-[#0F2C59] border border-blue-200 font-mono">
                      ${esc(rev.route)}
                    </span>
                  </div>
                  <p class="text-sm text-slate-700 leading-relaxed font-medium">
                    “${esc(t(rev.textAm, rev.textEn))}”
                  </p>
                </div>
                <div class="pt-4 border-t border-slate-100 flex items-center gap-3">
                  <div class="w-10 h-10 rounded-full bg-[#0F2C59] text-[#E5A93C] font-black text-sm flex items-center justify-center border-2 border-[#E5A93C] shrink-0">
                    ${esc((t(rev.nameAm, rev.nameEn) || 'N').charAt(0))}
                  </div>
                  <div>
                    <div class="text-sm font-black text-[#0F2C59] leading-tight">${esc(t(rev.nameAm, rev.nameEn))}</div>
                    <div class="text-xs font-semibold text-slate-500 mt-0.5">${esc(t(rev.roleAm, rev.roleEn))}</div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- FAQ -->
      <section class="py-16 bg-slate-50 border-y border-slate-200">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-10">
            <h2 class="text-2xl sm:text-4xl font-black text-[#0F2C59]">${esc(t('የተለመዱ ጥያቄዎችና መልሶቻቸው (FAQ)', 'Frequently Asked Questions'))}</h2>
          </div>
          <div class="space-y-3">
            ${D.faqs.map(f => {
              const open = state.openFaqs.has(f.id);
              return `
                <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <button type="button" data-faq="${f.id}" class="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50">
                    <span class="font-extrabold text-[#0F2C59] text-sm sm:text-base">${esc(t(f.qAm, f.qEn))}</span>
                    <span class="w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform ${open ? 'bg-[#0F2C59] text-white rotate-180' : 'bg-slate-100 text-slate-600'}">
                      <i data-lucide="chevron-down" class="w-4 h-4"></i>
                    </span>
                  </button>
                  ${open ? `<div class="px-5 pb-5 pt-2 text-slate-600 text-xs sm:text-sm leading-relaxed border-t border-slate-100 bg-slate-50/50">${esc(t(f.aAm, f.aEn))}</div>` : ''}
                </div>`;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- CTA Banner -->
      <section class="bg-[#0F2C59] text-white py-16 border-t-4 border-[#E5A93C] text-center">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <h2 class="text-3xl sm:text-5xl font-black tracking-tight">${esc(t('የገቢ ወይም የወጪ ንግድ ሰነዶችዎን ለማስለቀቅ ዝግጁ ነዎት?', 'Ready to clear your import or export consignments?'))}</h2>
          <p class="text-slate-200 max-w-xl mx-auto text-sm sm:text-base">${esc(t('ጥያቄዎን አሁኑኑ በኦንላይን ይላኩ፤ የኖሃዳ ትሬዲንግ ባለሙያዎች በፍጥነት ምላሽ ይሰጡዎታል።', 'Submit your trade clearance request online now. Our specialists will review and contact you shortly.'))}</p>
          <button type="button" data-nav="book" class="inline-flex items-center gap-2 h-14 px-8 rounded-xl bg-[#E5A93C] hover:bg-[#D97706] text-[#0F2C59] font-black text-sm shadow-xl border-2 border-white">
            <i data-lucide="file-text" class="w-5 h-5"></i>
            <span>${esc(t('ቦታ ያስይዙ / ይዘዙ', 'Reserve / Book Service'))}</span>
          </button>
        </div>
      </section>
    `;
  }

  function renderAbout() {
    const pillars = [
      {
        num: '01', icon: 'briefcase',
        titleAm: 'የንግድ እና የኢንቨስትመንት ፈቃድ ማማከር', titleEn: 'Trade & Investment Licensing',
        pointsAm: ['የንግድ ፈቃድ እና የኢንቨስትመንት ፈቃድ በአካልና በኦንላይን ማውጣትና ማማከር', 'የባንክ ፈቃድ (L/C, CAD) እና የፋይናንስ ሂደቶችን ማመቻቸት', 'ከቀረጥ ነፃ (Duty-Free) መብቶችን ማማከርና ማስፈጸም'],
        pointsEn: ['Onsite & online consulting for Business and Investment licenses', 'Bank permit (LC / CAD) advisory and execution', 'Duty-free privileges advisory and regulatory processing']
      },
      {
        num: '02', icon: 'ship',
        titleAm: 'የውጭ ንግድ አጋርነት (Joint Venture) እና የባህር ጭነት', titleEn: 'Joint Venture & Ocean Shipping',
        pointsAm: ['ከቻይና፣ ዱባይ እና ሌሎች ሀገራት ካምፓኒዎች ጋር በጋራ ማስመጣት', 'ጭነቶችን እስከ ጅቡቲ ወደብ በመርከብ ድርጅቶች ማጓጓዝ', 'አስተማማኝ የመርከብ ቦታ ማስያዝ እና የኮንቴይነር ክትትል'],
        pointsEn: ['Joint Venture import partnerships with firms in China, Dubai & beyond', 'Ocean shipping from origin ports directly to Djibouti Port', 'Reliable carrier booking and end-to-end container tracking']
      },
      {
        num: '03', icon: 'shield-check',
        titleAm: 'የጉምሩክ ማስለቀቅ፣ መጋዘን እና የየብስ ትራንስፖርት', titleEn: 'Customs Clearance, Warehousing & Export',
        pointsAm: ['በሞጆ፣ ቃሊቲ፣ ሰመራ፣ ገላን እና አዳማ ደረቅ ወደቦች የጉምሩክ (eCMS) ማስለቀቅ', 'በጅቡቲ እና በደረቅ ወደቦች የመጋዘን እና የወደብ ስራዎች', 'ከጅቡቲ ወደብ ወደ ደረቅ ወደብ የየብስ ትራንስፖርት እና Export ሂደቶች'],
        pointsEn: ['Full eCMS customs clearance across Modjo, Kality, Semera, Gelan & Adama', 'Djibouti port handling and dry-port warehousing coordination', 'Inland container transport and complete Export process execution']
      }
    ];

    return `
      <section class="bg-[#0F2C59] text-white py-16 sm:py-24 border-b-4 border-[#E5A93C]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div class="lg:col-span-7 space-y-5">
            <span class="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 border border-[#E5A93C]/60 text-[#E5A93C] text-xs font-black uppercase tracking-widest">
              ${esc(t('ስለ ድርጅቱ · ABOUT COMPANY', 'ABOUT NOHADA TRADING PLC'))}
            </span>
            <h1 class="text-3xl sm:text-5xl font-black tracking-tight leading-tight">${esc(t(D.company.nameAm, D.company.nameEn))}</h1>
            <p class="text-lg font-extrabold text-[#E5A93C]">${esc(t(D.company.sloganAm, D.company.sloganEn))}</p>
            <p class="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              ${esc(t(
                'በኢትዮጵያ የሚገኝ ከንግድ፣ ከባንክና ከጉምሩክ ጋር የተያያዙ ጉዳዮችን ለማማከርና ለማስፈጸም የተቋቋመ ድርጅት ነው።',
                'Established in Ethiopia to advise on and execute trade, banking, and customs-related operations end-to-end — connecting international markets directly to Ethiopian businesses.'
              ))}
            </p>
            <div class="flex flex-wrap items-center gap-3 pt-2">
              <button type="button" data-nav="book" class="h-12 px-7 rounded-xl bg-[#E5A93C] hover:bg-[#D97706] text-[#0F2C59] font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg">
                <i data-lucide="file-text" class="w-4 h-4"></i>
                <span>${esc(t('የአገልግሎት ጥያቄ አቅርብ', 'REQUEST IMPORT SERVICE'))}</span>
              </button>
              <button type="button" data-nav="services" class="h-12 px-6 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/40 font-bold text-xs flex items-center gap-2">
                <span>${esc(t('አገልግሎቶቻችን', 'Explore Services'))}</span>
                <i data-lucide="arrow-right" class="w-4 h-4 text-[#E5A93C]"></i>
              </button>
            </div>
          </div>
          <div class="lg:col-span-5">
            <div class="relative rounded-3xl overflow-hidden border-2 border-[#E5A93C] shadow-2xl bg-[#07152B]">
              <img src="/nohada-hero.jpg" alt="Nohada Trading Global Freight" class="w-full h-72 sm:h-80 object-cover" />
              <div class="p-5 bg-[#07152B]/95 border-t border-[#E5A93C]/40 flex items-center justify-between text-xs">
                <div>
                  <div class="text-[#E5A93C] font-black uppercase tracking-wider">${esc(t('ዋና መስመሮች', 'ACTIVE TRADE LANES'))}</div>
                  <div class="text-white font-bold mt-1">CN China · AE Dubai → DJ Djibouti → ET Ethiopia</div>
                </div>
                <i data-lucide="map-pin" class="w-6 h-6 text-[#E5A93C] shrink-0"></i>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="py-20 bg-[#F8FAFC] border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center max-w-2xl mx-auto mb-14 space-y-2">
            <span class="text-xs font-black uppercase tracking-widest text-[#1D4ED8] bg-white px-3 py-1 rounded-full border border-blue-200 inline-block">${esc(t('ዋና የስራ መስኮች', 'CORE PILLARS'))}</span>
            <h2 class="text-3xl sm:text-4xl font-black text-[#0F2C59]">${esc(t('የኖሃዳ ትሬዲንግ 3ቱ ዋና ምሶሶዎች', 'What We Execute For Your Business'))}</h2>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            ${pillars.map(p => `
              <div class="bg-white rounded-3xl p-7 border border-slate-200 hover:border-[#1D4ED8] shadow-sm hover:shadow-xl transition-all flex flex-col gap-5">
                <div class="flex items-center justify-between">
                  <div class="w-12 h-12 rounded-2xl bg-[#EFF6FF] border border-blue-200 flex items-center justify-center">
                    <i data-lucide="${p.icon}" class="w-6 h-6 text-[#1D4ED8]"></i>
                  </div>
                  <span class="text-2xl font-mono font-black text-[#E5A93C]">${p.num}</span>
                </div>
                <h3 class="text-xl font-black text-[#0F2C59] leading-snug">${esc(t(p.titleAm, p.titleEn))}</h3>
                <ul class="space-y-3 pt-2 border-t border-slate-100">
                  ${(state.locale === 'am' ? p.pointsAm : p.pointsEn).map(pt => `
                    <li class="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <i data-lucide="check-circle-2" class="w-4 h-4 text-[#D97706] shrink-0 mt-0.5"></i>
                      <span>${esc(pt)}</span>
                    </li>
                  `).join('')}
                </ul>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderServices() {
    return `
      <div class="bg-[#F8FAFC] min-h-screen">
        <section class="bg-[#0F2C59] text-white py-16 sm:py-20 border-b-4 border-[#E5A93C]">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
            <span class="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 border border-[#E5A93C]/60 text-[#E5A93C] text-xs font-black uppercase tracking-widest">
              ${esc(t('የኖሃዳ ትሬዲንግ አገልግሎቶች', 'NOHADA TRADING SERVICES'))}
            </span>
            <h1 class="text-3xl sm:text-5xl font-black tracking-tight">${esc(t('ሁሉን አቀፍ የንግድ እና የሎጂስቲክስ መፍትሄዎች', 'Our Core Services & Capabilities'))}</h1>
            <p class="text-slate-200 text-sm sm:text-base max-w-2xl mx-auto">${esc(t('ከዓለም አቀፍ ግዥ እና የመርከብ ጭነት ጀምሮ እስከ eCMS የጉምሩክ ማስለቀቅና መጋዘንዎ ድረስ።', 'From global sourcing and ocean shipping to eCMS customs clearance and final warehouse delivery.'))}</p>
          </div>
        </section>
        <section class="py-16">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${D.services.map(s => `
              <div data-nav="book" class="cursor-pointer group bg-white rounded-3xl border border-slate-200 p-8 shadow-sm hover:shadow-2xl hover:border-[#1D4ED8] transition-all flex flex-col justify-between min-h-[340px]">
                <div class="space-y-5">
                  <div class="flex items-center justify-between">
                    <div class="w-14 h-14 rounded-2xl bg-[#1D4ED8] group-hover:bg-[#0F2C59] text-white flex items-center justify-center shadow-lg transition-colors">
                      <i data-lucide="${s.icon}" class="w-7 h-7"></i>
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-wider bg-blue-50 text-[#1D4ED8] px-3 py-1.5 rounded-full border border-blue-100">${esc(t(s.badgeAm, s.badgeEn))}</span>
                  </div>
                  <h2 class="text-xl font-black uppercase text-[#0F2C59] group-hover:text-[#1D4ED8] transition-colors">${esc(t(s.titleAm, s.titleEn))}</h2>
                  <p class="text-slate-600 text-sm leading-relaxed">${esc(t(s.descAm, s.descEn))}</p>
                </div>
                <div class="pt-5 mt-5 border-t border-slate-100 flex items-center justify-between">
                  <span class="text-[#1D4ED8] font-black text-xs uppercase tracking-widest flex items-center gap-1.5">
                    <span>${esc(t('አገልግሎቱን ይጀምሩ', 'START THIS SERVICE'))}</span>
                    <i data-lucide="arrow-right" class="w-4 h-4 text-[#D97706]"></i>
                  </span>
                  <span class="text-xs font-mono font-bold text-slate-400">${s.num}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function detectCarrierByRef(ref) {
    const clean = String(ref || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) return null;
    return (D.internationalCarriers || []).find(c =>
      (c.prefixes || []).some(p => clean.startsWith(p))
    ) || null;
  }

  function renderInternationalTrackPanel(refValue) {
    const ref = String(refValue || '').trim();
    const detected = detectCarrierByRef(ref);
    const carriers = D.internationalCarriers || [];
    return `
      <div class="bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#1D4ED8]/30 shadow-xl space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <span class="inline-flex items-center gap-1.5 text-[#1D4ED8] text-[10px] font-black uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              <i data-lucide="globe" class="w-3.5 h-3.5"></i>
              <span>${esc(t('ዓለም አቀፍ የመርከብ ክትትል', 'INTERNATIONAL CARRIER LIVE TRACKING'))}</span>
            </span>
            <h2 class="text-xl font-black text-[#0F2C59] mt-2">${esc(t('በቀጥታ በመርከብ ድርጅቱ ድረ-ገጽ ላይ ይከታተሉ', 'Track B/L or Container on Official Carrier Sites'))}</h2>
            <p class="text-xs text-slate-600 mt-1">
              ${esc(t(
                'የ B/L ወይም Container ቁጥርዎን አስገብተው የመርከብ ድርጅቱን ይምረጡ — ቁጥሩ በቀጥታ ወደዚያ ድረ-ገጽ ይወሰዳል ወይም ይቀዳል (Auto-copy)።',
                'Enter your B/L or Container number and click your shipping line — the number is sent directly or copied for instant tracking.'
              ))}
            </p>
          </div>
          ${detected ? `
            <div class="px-3.5 py-2 rounded-xl bg-[#FEF3C7] border border-[#E5A93C] text-xs font-black text-[#0F2C59] shrink-0">
              ${esc(t('የተገኘ መርከብ፡', 'Detected Carrier:'))} ${esc(detected.name)}
            </div>
          ` : ''}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          ${carriers.map(c => {
            const isMatch = detected && detected.id === c.id;
            const href = c.url(ref);
            return `
              <a href="${href}" target="_blank" rel="noopener noreferrer" data-carrier-link="${esc(c.id)}" data-carrier-ref="${esc(ref)}"
                class="group p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                  isMatch
                    ? 'bg-blue-50 border-[#1D4ED8] shadow-md'
                    : 'bg-[#F8FAFC] border-slate-200 hover:border-[#E5A93C] hover:bg-white'
                }">
                <img src="${c.logo}" alt="${esc(c.name)}" class="h-10 w-auto max-w-[140px] object-contain" loading="lazy" />
                <span class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F2C59] group-hover:bg-[#1D4ED8] text-white text-[10px] font-black uppercase shrink-0">
                  <span>${esc(t('ክፈት', 'Track'))}</span>
                  <i data-lucide="external-link" class="w-3 h-3 text-[#E5A93C]"></i>
                </span>
              </a>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderTrack() {
    const stages = [
      { step: 1, am: 'ጥያቄ እና ግዥ', en: 'Order & Sourcing', icon: 'globe' },
      { step: 2, am: 'የባህር / አየር ጭነት', en: 'Ocean / Air Freight', icon: 'ship' },
      { step: 3, am: 'ጅቡቲ ወደብ', en: 'Djibouti Port', icon: 'anchor' },
      { step: 4, am: 'eCMS ጉምሩክ', en: 'eCMS Clearance', icon: 'shield-check' },
      { step: 5, am: 'የየብስ ትራንስፖርት', en: 'Inland Transport', icon: 'truck' },
      { step: 6, am: 'መጋዘን መድረስ', en: 'Warehouse Delivery', icon: 'package' }
    ];
    const r = state.trackResult;

    return `
      <div class="bg-slate-50 min-h-screen py-12 sm:py-16">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div class="text-center max-w-2xl mx-auto space-y-3">
            <span class="inline-flex items-center gap-1.5 text-[#D97706] text-xs font-black uppercase tracking-widest bg-[#FEF3C7] px-3.5 py-1 rounded-full border border-[#E5A93C]">
              <i data-lucide="ship" class="w-3.5 h-3.5"></i>
              <span>${esc(t('የኖሃዳ ጭነት እና ጉምሩክ ክትትል', 'NOHADA CARGO & CUSTOMS TRACKER'))}</span>
            </span>
            <h1 class="text-3xl sm:text-4xl font-black text-[#0F2C59]">${esc(t('ዕቃዎ የት እንደደረሰ ይከታተሉ', 'Track Your Cargo & Clearance'))}</h1>
            <p class="text-xs sm:text-sm text-slate-600 font-medium">${esc(t('የ File Ref No.፣ Bill of Lading (B/L) ወይም Container ቁጥር ያስገቡ።', 'Enter your File Ref No., Bill of Lading (B/L), or Container Number to check live status.'))}</p>
          </div>

          <div class="bg-white rounded-3xl p-5 sm:p-7 border-2 border-[#E5A93C] shadow-xl">
            <form id="nhTrackForm" class="flex flex-col sm:flex-row gap-3">
              <div class="relative flex-grow">
                <i data-lucide="search" class="w-5 h-5 text-[#D97706] absolute left-4 top-1/2 -translate-y-1/2"></i>
                <input id="nhTrackInput" type="text" value="${esc(state.trackQuery)}"
                  placeholder="${esc(t('ምሳሌ፡ ABM00240/26, ZSN0899042 ወይም MSCU4829104', 'e.g. ABM00240/26, ZSN0899042, or MSCU4829104'))}"
                  class="w-full h-12 pl-12 pr-4 bg-slate-50 border-2 border-slate-200 focus:border-[#0F2C59] rounded-xl font-mono font-bold text-sm text-[#0F2C59] outline-none" />
              </div>
              <select id="nhTrackCarrier" aria-label="Carrier"
                class="h-12 px-3 bg-slate-50 border-2 border-slate-200 focus:border-[#0F2C59] rounded-xl text-xs font-extrabold text-[#0F2C59] outline-none sm:w-48 shrink-0">
                <option value="auto" ${state.trackCarrier === 'auto' ? 'selected' : ''}>${esc(t('Nohada ERP (ወይም Auto)', 'Nohada ERP (Auto)'))}</option>
                ${(D.internationalCarriers || []).map(c => `<option value="${esc(c.id)}" ${state.trackCarrier === c.id ? 'selected' : ''}>${esc(c.name)} (Live)</option>`).join('')}
              </select>
              <button type="submit" class="h-12 px-8 rounded-xl bg-[#0F2C59] hover:bg-[#1D4ED8] text-white font-black text-sm flex items-center justify-center gap-2 shadow-md border border-[#E5A93C] shrink-0">
                <i data-lucide="search" class="w-4 h-4 text-[#E5A93C]"></i>
                <span>${esc(state.trackLoading ? t('በመፈለግ ላይ...', 'Searching...') : t('ፈልግ', 'Track Cargo'))}</span>
              </button>
            </form>
            <div class="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span class="text-slate-500 font-bold">${esc(t('የሙከራ ቁጥሮች፡', 'Quick Track:'))}</span>
              ${D.quickTracks.map(q => `
                <button type="button" data-quick-track="${esc(q.trackingId)}"
                  class="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0F2C59] border border-blue-200 font-mono font-bold transition-colors">
                  ${esc(q.trackingId)} (${esc(q.containerNo)})
                </button>
              `).join('')}
            </div>
          </div>

          ${r ? `
            <div class="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl space-y-6">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="px-3 py-1 rounded-lg bg-[#0F2C59] text-[#E5A93C] font-mono font-black text-xs">${esc(r.trackingId)}</span>
                    <span class="px-3 py-1 rounded-lg bg-blue-50 text-[#1D4ED8] border border-blue-200 font-mono font-bold text-xs">B/L: ${esc(r.blNumber)}</span>
                    <span class="px-3 py-1 rounded-lg bg-[#FEF3C7] text-[#0F2C59] border border-[#E5A93C] font-bold text-xs">${esc(t(r.etaAm, r.etaEn))}</span>
                  </div>
                  <h2 class="text-xl font-black text-[#0F2C59] pt-2">${esc(r.companyName)}</h2>
                  <p class="text-xs text-slate-600 font-semibold">${esc(t(r.cargoDescAm, r.cargoDescEn))}</p>
                </div>
                <div class="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 text-xs space-y-1.5 min-w-[240px]">
                  <div class="font-bold text-[#0F2C59]">${esc(t(r.originAm, r.originEn))} → ${esc(t(r.destinationAm, r.destinationEn))}</div>
                  <div class="text-slate-700 font-mono font-semibold">Container: ${esc(r.containerNo)}</div>
                  <div class="text-[#1D4ED8] font-black">${esc(t(`eCMS ሰነዶች፡ ${r.docsVerified} / 10`, `eCMS Docs: ${r.docsVerified} / 10 Verified`))}</div>
                </div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                ${stages.map(s => {
                  const done = (r.currentStage || 1) > s.step;
                  const curr = (r.currentStage || 1) === s.step;
                  return `
                    <div class="p-4 rounded-2xl border-2 text-center flex flex-col items-center gap-2 ${
                      curr ? 'bg-[#0F2C59] text-white border-[#E5A93C] shadow-lg' :
                      done ? 'bg-blue-50 text-[#0F2C59] border-[#1D4ED8]' : 'bg-slate-50 text-slate-400 border-slate-200'
                    }">
                      <div class="w-10 h-10 rounded-xl flex items-center justify-center ${
                        curr ? 'bg-[#E5A93C] text-[#0F2C59]' :
                        done ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-400 border border-slate-200'
                      }">
                        <i data-lucide="${done ? 'check-circle-2' : s.icon}" class="w-5 h-5"></i>
                      </div>
                      <span class="text-xs font-extrabold leading-tight">${esc(t(s.am, s.en))}</span>
                    </div>`;
                }).join('')}
              </div>

              <div class="p-4 rounded-2xl bg-[#FEF3C7]/60 border border-[#E5A93C] text-xs">
                <div class="font-black text-[#0F2C59]">${esc(t('የቅርብ ጊዜ መረጃ', 'Latest Status Update'))}</div>
                <p class="text-slate-700 font-semibold mt-0.5">${esc(t(r.lastUpdateAm, r.lastUpdateEn))}</p>
              </div>
            </div>
          ` : state.trackNotFound ? `
            <div class="bg-white rounded-3xl p-8 border-2 border-slate-200 text-center space-y-4 shadow-md">
              <i data-lucide="package" class="w-12 h-12 text-[#D97706] mx-auto"></i>
              <h3 class="text-lg font-black text-[#0F2C59]">${esc(t('ጭነቱ በ Nohada ERP ውስጥ አልተገኘም', 'Not Found in Nohada Internal Records'))}</h3>
              <p class="text-xs text-slate-600 max-w-md mx-auto">${esc(t('ቁጥሩን ከታች ባሉት ዓለም አቀፍ የመርከብ ድርጅቶች ድረ-ገጽ ላይ በቀጥታ መከታተል ይችላሉ።', 'You can track this B/L or Container directly on the official international carrier website below.'))}</p>
            </div>
          ` : ''}

          ${renderInternationalTrackPanel(state.trackQuery || (r && (r.blNumber || r.containerNo)) || '')}
        </div>
      </div>
    `;
  }

  function renderContact() {
    const c = D.company;
    return `
      <div class="bg-slate-50 min-h-screen pb-20">
        <section class="bg-[#0F2C59] text-white pt-14 pb-20 border-b-4 border-[#E5A93C] text-center">
          <div class="max-w-7xl mx-auto px-4 space-y-4">
            <span class="text-[#E5A93C] text-xs font-black uppercase tracking-widest bg-white/10 px-4 py-1.5 rounded-full border border-white/20">NOHADA TRADING PLC · ኖሃዳ ትሬዲንግ</span>
            <h1 class="text-3xl sm:text-5xl font-black">${esc(t('አድራሻና ቀጥታ መገናኛዎቻችን', 'Contact & Office Location'))}</h1>
            <p class="text-slate-200 text-sm max-w-2xl mx-auto">${esc(t('በመርካቶ የሚገኘውን ዋና ቢሮአችንን ለመጎብኘት፣ በስልክ ለመደወል ወይም በኢሜይል መልእክት ለመላክ።', 'Contact our head office at Merkato, Addis Ababa, call our direct hotlines, or email us.'))}</p>
          </div>
        </section>

        <section class="max-w-7xl mx-auto px-4 -mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
          <div class="bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-md flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-200 shrink-0"><i data-lucide="phone" class="w-6 h-6 text-[#D97706]"></i></div>
            <div>
              <p class="text-[10px] font-black uppercase text-[#0F2C59]">${esc(t('የስልክ ቁጥሮች', 'Direct Phone Lines'))}</p>
              <p class="text-sm font-mono font-black text-[#0F2C59]">${esc(c.phone1)}</p>
              <p class="text-xs font-mono font-bold text-slate-600">${esc(c.phone2)} | ${esc(c.phone3)}</p>
            </div>
          </div>
          <div class="bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-md flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-200 shrink-0"><i data-lucide="mail" class="w-6 h-6 text-[#D97706]"></i></div>
            <div>
              <p class="text-[10px] font-black uppercase text-[#0F2C59]">${esc(t('ኢሜይል', 'Email Address'))}</p>
              <a href="mailto:${c.email}" class="text-sm font-mono font-extrabold text-[#0F2C59] hover:underline">${esc(c.email)}</a>
            </div>
          </div>
          <div class="bg-white p-6 rounded-2xl border-2 border-slate-200 shadow-md flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-200 shrink-0"><i data-lucide="map-pin" class="w-6 h-6 text-[#D97706]"></i></div>
            <div>
              <p class="text-[10px] font-black uppercase text-[#0F2C59]">Merkato · Addis Ababa</p>
              <p class="text-xs font-black text-[#0F2C59]">${esc(t('መርካቶ ሲኒማ ራስ ሶሳ ህንጻ 9ኛ ፎቅ', 'Ras Sosa Bldg. 9th Floor No 905'))}</p>
            </div>
          </div>
        </section>

        <section class="max-w-7xl mx-auto px-4 pt-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div class="bg-white p-8 rounded-3xl border-2 border-slate-200 shadow-lg space-y-5 text-sm">
            <h2 class="text-xl font-black text-[#0F2C59] border-b border-slate-200 pb-3">${esc(t(c.nameAm, c.nameEn))}</h2>
            <p class="text-slate-700 font-semibold">${esc(t(c.addressAm, c.addressEn))}</p>
            <p class="text-slate-700 font-mono font-bold">${esc(c.phoneFormatted)}</p>
            <p class="text-slate-600">${esc(t(c.hoursAm, c.hoursEn))}</p>
            <button type="button" data-nav="book" class="w-full h-12 rounded-xl bg-[#0F2C59] hover:bg-[#1D4ED8] text-white font-black text-sm border border-[#E5A93C]">
              ${esc(t('ቦታ ያስይዙ / ይዘዙ', 'Reserve / Book Service'))}
            </button>
          </div>

          <div class="bg-white p-8 rounded-3xl border-2 border-slate-200 shadow-lg">
            <h2 class="text-lg font-black text-[#0F2C59] border-b border-slate-200 pb-3 mb-5">${esc(t('ፈጣን ጥያቄ ይላኩ', 'Send Us a Direct Message'))}</h2>
            ${state.contactSent ? `
              <div class="p-6 bg-blue-50 rounded-2xl border-2 border-[#E5A93C] text-center space-y-2">
                <i data-lucide="check-circle-2" class="w-10 h-10 text-[#0F2C59] mx-auto"></i>
                <p class="text-sm font-bold text-[#0F2C59]">${esc(t('እናመሰግናለን! መልእክትዎ ደርሶናል።', 'Thank you! Your message has been received.'))}</p>
              </div>
            ` : `
              <form id="nhContactForm" class="space-y-4 text-xs">
                <div>
                  <label class="block font-extrabold text-[#0F2C59] mb-1">${esc(t('ሙሉ ስም *', 'Full Name *'))}</label>
                  <input required name="name" class="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-[#0F2C59]" />
                </div>
                <div>
                  <label class="block font-extrabold text-[#0F2C59] mb-1">${esc(t('ስልክ ቁጥር *', 'Phone Number *'))}</label>
                  <input required type="tel" name="phone" class="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold outline-none focus:border-[#0F2C59]" />
                </div>
                <div>
                  <label class="block font-extrabold text-[#0F2C59] mb-1">${esc(t('መልእክት', 'Message / Inquiry'))}</label>
                  <textarea rows="4" name="message" class="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-medium outline-none focus:border-[#0F2C59]"></textarea>
                </div>
                <button type="submit" class="w-full h-12 rounded-xl bg-[#0F2C59] hover:bg-blue-900 text-white font-black text-xs border border-[#E5A93C]">
                  ${esc(t('መልእክት ላክ', 'Send Message'))}
                </button>
              </form>
            `}
          </div>
        </section>
      </div>
    `;
  }

  function renderBook() {
    const attachedCount = Object.values(state.bookDocs).filter(d => d && d.attached).length;

    if (state.bookSubmitted) {
      return `
        <div class="py-16 px-4 bg-slate-50 min-h-[75vh] flex items-center justify-center">
          <div class="max-w-xl w-full bg-white rounded-3xl p-8 border-2 border-slate-200 shadow-xl text-center space-y-5">
            <div class="w-20 h-20 rounded-full bg-[#0F2C59] text-[#E5A93C] flex items-center justify-center mx-auto border-4 border-[#E5A93C]">
              <i data-lucide="check" class="w-10 h-10"></i>
            </div>
            <h2 class="text-2xl sm:text-3xl font-black text-[#0F2C59]">${esc(t('እናመሰግናለን! ጥያቄዎ ደርሶናል', 'Thank You! Request Submitted'))}</h2>
            <p class="text-sm text-slate-600">${esc(t('የኖሃዳ ትሬዲንግ ባለሙያዎች ሰነዶችዎን መርምረው በቅርቡ ያነጋግሩዎታል።', 'Our customs clearance team will review your eCMS documents and contact you shortly.'))}</p>
            <div class="p-4 bg-blue-50 rounded-2xl border border-blue-200 text-left text-xs space-y-1">
              <p class="font-bold text-[#0F2C59]">${esc(state.bookForm.fullName)} ${state.bookForm.companyName ? `— ${esc(state.bookForm.companyName)}` : ''}</p>
              <p class="font-mono text-slate-700">${esc(state.bookForm.phone)}</p>
              <p class="text-slate-700">${esc(state.bookForm.address)}</p>
              <p class="font-bold text-[#0F2C59] pt-1">${esc(t(`የተያያዙ ሰነዶች፦ ${attachedCount} / 10`, `Attached eCMS Documents: ${attachedCount} / 10`))}</p>
            </div>
            <button type="button" id="nhBookResetBtn" class="w-full h-12 rounded-xl bg-[#0F2C59] text-white font-black text-sm border border-[#E5A93C]">
              ${esc(t('ወደ መነሻ ገጽ ተመለስ', 'Return to Home'))}
            </button>
          </div>
        </div>
      `;
    }

    return `
      <div class="bg-slate-50 min-h-screen py-10">
        <div class="max-w-4xl mx-auto px-4 space-y-8">
          <div class="text-center space-y-2">
            <span class="text-[#D97706] text-xs font-black uppercase tracking-widest bg-amber-50 px-3 py-1 rounded-full border border-amber-200">NOHADA TRADING PLC</span>
            <h1 class="text-2xl sm:text-4xl font-black text-[#0F2C59]">${esc(t('የገቢ-ወጪ ንግድና የጉምሩክ ማስለቀቅ አገልግሎት ጥያቄ', 'Import & Customs Clearance Service Request'))}</h1>
          </div>

          <div class="flex items-center justify-center gap-6">
            ${[
              { n: 1, am: '1. ደንበኛ መረጃ', en: '1. Client Info' },
              { n: 2, am: '2. ሰነዶች (eCMS)', en: '2. Documents' },
              { n: 3, am: '3. ማረጋገጫ', en: '3. Confirm' }
            ].map(s => `
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-full font-black text-xs flex items-center justify-center border-2 ${
                  state.bookStep > s.n ? 'bg-[#0F2C59] text-white border-[#0F2C59]' :
                  state.bookStep === s.n ? 'bg-[#E5A93C] text-[#0F2C59] border-[#0F2C59]' : 'bg-white text-slate-400 border-slate-300'
                }">${s.n}</div>
                <span class="text-xs font-bold hidden sm:inline ${state.bookStep === s.n ? 'text-[#0F2C59]' : 'text-slate-400'}">${esc(t(s.am, s.en))}</span>
              </div>
            `).join('')}
          </div>

          ${state.bookStep === 1 ? `
            <form id="nhBookStep1" class="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl space-y-5 text-xs">
              <h2 class="text-lg font-black text-[#0F2C59] border-b border-slate-200 pb-3">${esc(t('ደረጃ 1፦ የደንበኛ መረጃ', 'Step 1: Client & Company Information'))}</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="font-extrabold text-[#0F2C59] block mb-1">${esc(t('ሙሉ ስም *', 'Full Name *'))}</label>
                  <input required name="fullName" value="${esc(state.bookForm.fullName)}" class="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-[#0F2C59]" />
                </div>
                <div>
                  <label class="font-extrabold text-[#0F2C59] block mb-1">${esc(t('የድርጅት ስም', 'Company Name (Optional)'))}</label>
                  <input name="companyName" value="${esc(state.bookForm.companyName)}" class="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-[#0F2C59]" />
                </div>
                <div>
                  <label class="font-extrabold text-[#0F2C59] block mb-1">${esc(t('ስልክ ቁጥር *', 'Phone Number *'))}</label>
                  <input required type="tel" name="phone" value="${esc(state.bookForm.phone)}" placeholder="0911 23 45 67" class="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold outline-none focus:border-[#0F2C59]" />
                </div>
                <div>
                  <label class="font-extrabold text-[#0F2C59] block mb-1">${esc(t('አድራሻ *', 'Address *'))}</label>
                  <input required name="address" value="${esc(state.bookForm.address)}" placeholder="${esc(t('አዲስ አበባ፣ መርካቶ / ቦሌ', 'Addis Ababa, Merkato / Bole'))}" class="w-full h-11 px-3.5 bg-slate-50 border border-slate-300 rounded-xl font-bold outline-none focus:border-[#0F2C59]" />
                </div>
              </div>
              <div class="flex justify-end pt-2">
                <button type="submit" class="h-12 px-6 rounded-xl bg-[#0F2C59] text-white font-black text-xs border border-[#E5A93C]">
                  ${esc(t('ወደ ሰነዶች ይቀጥሉ ›', 'Continue to Documents ›'))}
                </button>
              </div>
            </form>
          ` : state.bookStep === 2 ? `
            <div class="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl space-y-5 text-xs">
              <div class="border-b border-slate-200 pb-3">
                <h2 class="text-lg font-black text-[#0F2C59]">${esc(t('ደረጃ 2፦ የጉምሩክ (eCMS) ሰነዶች', 'Step 2: eCMS Single Window Documents'))}</h2>
                <p class="text-[#D97706] font-bold mt-0.5">${esc(t(`${attachedCount} / 10 ሰነዶች ተያይዘዋል`, `${attachedCount} / 10 Attached`))}</p>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                ${D.ecmsDocuments.map(doc => {
                  const st = state.bookDocs[doc.apiCode] || {};
                  return `
                    <div class="p-3.5 rounded-2xl border-2 flex items-center justify-between gap-2 ${st.attached ? 'bg-blue-50 border-[#1D4ED8]' : 'bg-slate-50 border-slate-200'}">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-8 h-8 rounded-lg font-mono font-black text-xs flex items-center justify-center shrink-0 ${st.attached ? 'bg-[#E5A93C] text-[#0F2C59]' : 'bg-[#0F2C59] text-[#E5A93C]'}">${doc.code}</span>
                        <div class="min-w-0">
                          <div class="font-extrabold text-[#0F2C59] truncate">${esc(t(doc.nameAm, doc.nameEn))}</div>
                          ${st.fileName ? `<div class="text-[10px] font-mono text-[#1D4ED8] truncate">${esc(st.fileName)}</div>` : ''}
                        </div>
                      </div>
                      ${st.attached
                        ? `<button type="button" data-remove-doc="${doc.apiCode}" class="px-2.5 py-1.5 rounded-lg bg-[#0F2C59] text-[#E5A93C] font-black text-[11px]">${esc(t('አስወግድ', 'Remove'))}</button>`
                        : `<label class="cursor-pointer px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-[#0F2C59] text-[#0F2C59] font-bold text-[11px]">
                             ${esc(t('አያይዝ', 'Attach'))}
                             <input type="file" data-doc-input="${doc.apiCode}" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" class="hidden" />
                           </label>`
                      }
                    </div>`;
                }).join('')}
              </div>
              <div class="flex items-center justify-between pt-3 border-t border-slate-200">
                <button type="button" data-book-step="1" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold">${esc(t('‹ ተመለስ', '‹ Back'))}</button>
                <button type="button" id="nhBookToStep3" class="h-12 px-6 rounded-xl bg-[#0F2C59] text-white font-black border border-[#E5A93C]">${esc(t('ወደ ማረጋገጫ ›', 'Proceed to Summary ›'))}</button>
              </div>
            </div>
          ` : `
            <div class="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl space-y-5 text-xs">
              <h2 class="text-lg font-black text-[#0F2C59] border-b border-slate-200 pb-3">${esc(t('ደረጃ 3፦ ያረጋግጡና ይላኩ', 'Step 3: Review & Submit Request'))}</h2>
              <div class="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <p class="font-extrabold text-[#0F2C59] text-sm">${esc(state.bookForm.fullName)} ${state.bookForm.companyName ? `— ${esc(state.bookForm.companyName)}` : ''}</p>
                <p class="font-mono font-bold text-slate-700">${esc(state.bookForm.phone)}</p>
                <p class="font-bold text-slate-700">${esc(state.bookForm.address)}</p>
                <p class="font-bold text-[#0F2C59] pt-1">${esc(t(`የተያያዙ eCMS ሰነዶች፦ ${attachedCount} / 10`, `Attached eCMS Documents: ${attachedCount} / 10`))}</p>
              </div>
              <div class="flex items-center justify-between pt-3 border-t border-slate-200">
                <button type="button" data-book-step="2" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold">${esc(t('‹ ተመለስ', '‹ Back'))}</button>
                <button type="button" id="nhBookSubmitBtn" ${state.bookSubmitting ? 'disabled' : ''} class="h-14 px-8 rounded-xl bg-[#0F2C59] hover:bg-blue-900 text-white font-black text-sm border-2 border-[#E5A93C]">
                  ${esc(state.bookSubmitting ? t('እየተላከ ነው...', 'Submitting...') : t('ጥያቄውን ላክ — SUBMIT', 'SUBMIT SERVICE REQUEST'))}
                </button>
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function renderFooter() {
    const c = D.company;
    return `
      <footer class="bg-white text-[#0F2C59] pt-8 pb-8 border-t border-slate-200 nh-footer-dots">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-200">
            <div class="flex flex-wrap items-center justify-center gap-6 text-[11px] font-extrabold tracking-widest uppercase">
              <a href="${c.telegramUrl}" target="_blank" rel="noreferrer" class="flex items-center gap-1.5 hover:text-[#1D4ED8]"><i data-lucide="send" class="w-3.5 h-3.5 text-[#1D4ED8]"></i><span>${esc(t('ቴሌግራም', 'TELEGRAM'))}</span></a>
              <a href="tel:${c.phoneMainRaw}" class="flex items-center gap-1.5 hover:text-[#1D4ED8]"><i data-lucide="phone" class="w-3.5 h-3.5 text-[#1D4ED8]"></i><span>${esc(t('ስልክ', 'PHONE'))}</span></a>
              <a href="mailto:${c.email}" class="flex items-center gap-1.5 hover:text-[#1D4ED8]"><i data-lucide="mail" class="w-3.5 h-3.5 text-[#1D4ED8]"></i><span>${esc(t('ኢሜይል', 'EMAIL'))}</span></a>
            </div>
            <button type="button" data-nav="home" class="w-11 h-11 rounded-xl bg-[#0F2C59] p-1 border-2 border-[#E5A93C] shadow-sm">
              <img src="/nohada-logo.png" alt="Nohada Logo" class="w-full h-full object-contain rounded-lg" />
            </button>
            <nav class="flex flex-wrap items-center justify-center gap-5 text-[11px] font-extrabold tracking-widest uppercase">
              ${D.nav.map(n => `<button type="button" data-nav="${n.id}" class="hover:text-[#1D4ED8]">${esc(t(n.labelAm, n.labelEn))}</button>`).join('')}
            </nav>
          </div>
          <div class="py-8 sm:py-12 border-b border-slate-200 text-center select-none">
            <div class="font-serif-brand font-black tracking-tight text-[#0F2C59] leading-none text-4xl sm:text-6xl lg:text-[5rem] uppercase">
              ${esc(t('ኖሃዳ ትሬዲንግ', 'NOHADA TRADING'))}
            </div>
          </div>
          <div class="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-slate-500">
            <div>${esc(t('© 2026 ኖሃዳ ትሬዲንግ ኃ/የተ/የግ/ማ. መብቱ በህግ የተጠበቀ ነው።', '© 2026 NOHADA TRADING PLC. ALL RIGHTS RESERVED.'))}</div>
            <div class="inline-flex items-center gap-2 text-slate-600">
              <span>${esc(t('የተሰራው በ', 'BUILT BY'))}</span>
              <img src="/wisehub-logo.png" alt="WiseHub Digital" class="h-5 w-auto object-contain" />
              <span class="font-black text-[#0F2C59]">WiseHub Digital</span>
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  function renderFloatingChat() {
    const c = D.company;
    return `
      <div class="fixed bottom-6 left-5 z-40">
        ${state.chatOpen ? `
          <div class="mb-3 w-72 bg-white rounded-2xl border-2 border-[#E5A93C] shadow-2xl overflow-hidden text-xs">
            <div class="bg-[#0F2C59] text-white px-4 py-3 flex items-center justify-between">
              <span class="font-black">${esc(t('ፈጣን ድጋፍ', 'Quick Support'))}</span>
              <button type="button" id="nhChatToggle" class="text-slate-200 hover:text-white"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
            <div class="p-4 space-y-2.5">
              <a href="tel:${c.phoneMainRaw}" class="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 font-bold text-[#0F2C59]">
                <i data-lucide="phone" class="w-4 h-4 text-[#D97706]"></i><span>${esc(c.phone2)}</span>
              </a>
              <a href="${c.telegramUrl}" target="_blank" rel="noreferrer" class="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 font-bold text-[#0F2C59]">
                <i data-lucide="send" class="w-4 h-4 text-[#1D4ED8]"></i><span>Telegram</span>
              </a>
              <button type="button" data-nav="book" class="w-full h-10 rounded-xl bg-[#0F2C59] text-white font-black border border-[#E5A93C]">
                ${esc(t('ቦታ ያስይዙ', 'Reserve Service'))}
              </button>
            </div>
          </div>
        ` : ''}
        <button type="button" id="nhChatFab" aria-label="Support chat"
          class="w-12 h-12 rounded-full bg-[#0F2C59] hover:bg-[#1D4ED8] text-[#E5A93C] border-2 border-[#E5A93C] shadow-2xl flex items-center justify-center transition-transform hover:scale-105">
          <i data-lucide="message-square" class="w-5 h-5"></i>
        </button>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById('app');
    if (!root) return;

    let body = '';
    if (state.view === 'home') body = renderHome();
    else if (state.view === 'about') body = renderAbout();
    else if (state.view === 'services') body = renderServices();
    else if (state.view === 'track') body = renderTrack();
    else if (state.view === 'contact') body = renderContact();
    else if (state.view === 'book') body = renderBook();
    else body = renderHome();

    root.innerHTML = `${renderHeader()}<main>${body}</main>${renderFooter()}${renderFloatingChat()}`;
    if (window.lucide) window.lucide.createIcons();
    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.getAttribute('data-nav')));
    });

    const langBtn = document.getElementById('nhLangBtn');
    if (langBtn) langBtn.addEventListener('click', toggleLocale);

    const mobileBtn = document.getElementById('nhMobileMenuBtn');
    if (mobileBtn) mobileBtn.addEventListener('click', () => { state.mobileMenuOpen = !state.mobileMenuOpen; render(); });

    const mobileClose = document.getElementById('nhMobileCloseBtn');
    if (mobileClose) mobileClose.addEventListener('click', () => { state.mobileMenuOpen = false; render(); });

    const mobileBackdrop = document.getElementById('nhMobileBackdrop');
    if (mobileBackdrop) mobileBackdrop.addEventListener('click', () => { state.mobileMenuOpen = false; render(); });

    const chatFab = document.getElementById('nhChatFab');
    if (chatFab) chatFab.addEventListener('click', () => { state.chatOpen = !state.chatOpen; render(); });

    const chatToggle = document.getElementById('nhChatToggle');
    if (chatToggle) chatToggle.addEventListener('click', () => { state.chatOpen = false; render(); });

    document.querySelectorAll('[data-faq]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-faq');
        if (state.openFaqs.has(id)) state.openFaqs.delete(id);
        else state.openFaqs.add(id);
        render();
      });
    });

    // Track form
    const carrierSelect = document.getElementById('nhTrackCarrier');
    if (carrierSelect) {
      carrierSelect.addEventListener('change', () => {
        state.trackCarrier = carrierSelect.value || 'auto';
      });
    }

    const trackForm = document.getElementById('nhTrackForm');
    if (trackForm) {
      trackForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('nhTrackInput');
        const q = (input?.value || '').trim();
        if (!q) return showToast(t('እባክዎ የመከታተያ ቁጥር ያስገቡ', 'Please enter a Tracking ID, B/L, or Container No.'), 'error');
        state.trackQuery = q;

        // If user explicitly chose an international carrier, open its official live tracking page directly
        if (state.trackCarrier && state.trackCarrier !== 'auto') {
          const chosen = (D.internationalCarriers || []).find(c => c.id === state.trackCarrier);
          if (chosen) {
            if (navigator.clipboard) navigator.clipboard.writeText(q).catch(() => {});
            window.open(chosen.url(q), '_blank', 'noopener,noreferrer');
            showToast(t(`${chosen.name} ተከፍቷል — ${q} ተቀድቷል`, `Opening ${chosen.name} — ${q} copied`), 'success');
            render();
            return;
          }
        }

        state.trackLoading = true;
        render();
        try {
          const { ok, data } = await API.trackShipment(q);
          if (ok && data.found) {
            state.trackResult = data;
            state.trackNotFound = false;
          } else {
            state.trackResult = null;
            state.trackNotFound = true;
          }
        } catch {
          state.trackResult = null;
          state.trackNotFound = true;
        }
        state.trackLoading = false;
        render();
      });
    }

    document.querySelectorAll('[data-carrier-link]').forEach(link => {
      link.addEventListener('click', () => {
        const ref = link.getAttribute('data-carrier-ref') || '';
        if (ref && navigator.clipboard) {
          navigator.clipboard.writeText(ref).catch(() => {});
          showToast(t(`ቁጥሩ (${ref}) ተቀድቷል — በመርከብ ሳይቱ ላይ ይለጥፉ`, `Copied ${ref} to clipboard for carrier site`), 'info');
        }
      });
    });

    document.querySelectorAll('[data-quick-track]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-quick-track');
        state.trackQuery = id;
        const fallback = D.quickTracks.find(x => x.trackingId === id);
        try {
          const { ok, data } = await API.trackShipment(id);
          state.trackResult = (ok && data.found) ? data : fallback;
          state.trackNotFound = false;
        } catch {
          state.trackResult = fallback;
          state.trackNotFound = false;
        }
        render();
      });
    });

    // Contact form
    const contactForm = document.getElementById('nhContactForm');
    if (contactForm) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        state.contactSent = true;
        showToast(t('ጥያቄዎ ደርሶናል፤ በቅርቡ እናሳውቃለን።', 'Inquiry received! We will contact you shortly.'), 'success');
        render();
      });
    }

    // Reserve / Book wizard
    const bookStep1 = document.getElementById('nhBookStep1');
    if (bookStep1) {
      bookStep1.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(bookStep1);
        state.bookForm = {
          fullName: String(fd.get('fullName') || '').trim(),
          companyName: String(fd.get('companyName') || '').trim(),
          phone: String(fd.get('phone') || '').trim(),
          address: String(fd.get('address') || '').trim()
        };
        state.bookStep = 2;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    document.querySelectorAll('[data-book-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.bookStep = Number(btn.getAttribute('data-book-step')) || 1;
        render();
      });
    });

    document.querySelectorAll('[data-doc-input]').forEach(input => {
      input.addEventListener('change', (e) => {
        const code = input.getAttribute('data-doc-input');
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          state.bookDocs[code] = { attached: true, fileName: file.name, fileUrl: ev.target.result };
          showToast(t('ሰነድ ተያይዟል', 'Document attached successfully'), 'success');
          render();
        };
        reader.readAsDataURL(file);
      });
    });

    document.querySelectorAll('[data-remove-doc]').forEach(btn => {
      btn.addEventListener('click', () => {
        delete state.bookDocs[btn.getAttribute('data-remove-doc')];
        render();
      });
    });

    const toStep3 = document.getElementById('nhBookToStep3');
    if (toStep3) {
      toStep3.addEventListener('click', () => {
        const count = Object.values(state.bookDocs).filter(d => d && d.attached).length;
        if (count === 0) {
          return showToast(t('ቢያንስ አንድ የ eCMS ሰነድ ያያይዙ', 'Please attach at least one eCMS document'), 'error');
        }
        state.bookStep = 3;
        render();
      });
    }

    const submitBook = document.getElementById('nhBookSubmitBtn');
    if (submitBook) {
      submitBook.addEventListener('click', async () => {
        state.bookSubmitting = true;
        render();
        const uploadedDocs = Object.entries(state.bookDocs)
          .filter(([, v]) => v && v.attached)
          .map(([code, v]) => ({ code, fileName: v.fileName || `${code}.pdf`, fileUrl: v.fileUrl || '' }));
        try {
          const { ok } = await API.submitReservation({
            ...state.bookForm,
            source: 'CLIENT_PORTAL',
            uploadedDocs
          });
          if (ok) {
            state.bookSubmitted = true;
            showToast(t('ጥያቄዎ በተሳካ ሁኔታ ተልኳል!', 'Reservation submitted successfully!'), 'success');
          } else {
            showToast(t('እባክዎ እንደገና ይሞክሩ', 'Failed to submit. Please try again.'), 'error');
          }
        } catch {
          showToast(t('የኢንተርኔት ግንኙነት ችግር', 'Network error. Please try again.'), 'error');
        }
        state.bookSubmitting = false;
        render();
      });
    }

    const resetBtn = document.getElementById('nhBookResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state.bookSubmitted = false;
        state.bookStep = 1;
        state.bookForm = { fullName: '', companyName: '', phone: '', address: '' };
        state.bookDocs = {};
        navigate('home');
      });
    }
  }

  window.addEventListener('popstate', () => {
    state.view = detectInitialView();
    render();
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.lang = state.locale;
    render();
  });
})();
