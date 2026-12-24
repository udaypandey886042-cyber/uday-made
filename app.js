(() => {
  const SHOP_EMAIL = 'klicksyte.in@gmail.com';
  const SHOP_PHONE = '8860423347';

  // ==================== 0. LIVE BULLION RATES (GOLDAPI.IO + 12H CACHE) ====================
  const GOLD_API_KEY = 'goldapi-a4e311f8b4204124dbf07890fcd91452-io';
  const BULLION_CACHE_KEY = 'uday_bullion_rates_v1';
  const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;

  const FALLBACK_RATES = {
    gold24k: 78450,
    gold22k: 71910,
    gold18k: 58840,
    silver1kg: 94500
  };

  function formatINR(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(Math.round(amount));
  }

  function renderBullionRates(rates, isLive) {
    const el24 = document.getElementById('rate24k');
    const el22 = document.getElementById('rate22k');
    const el18 = document.getElementById('rate18k');
    const elSilver = document.getElementById('rateSilver');
    const dot = document.getElementById('bullionLiveDot');

    if (el24) el24.textContent = formatINR(rates.gold24k);
    if (el22) el22.textContent = formatINR(rates.gold22k);
    if (el18) el18.textContent = formatINR(rates.gold18k);
    if (elSilver) elSilver.textContent = formatINR(rates.silver1kg);
    if (dot) dot.classList.toggle('fallback', !isLive);
  }

  async function initBullionRates() {
    try {
      const raw = localStorage.getItem(BULLION_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        if (cached && cached.rates && Date.now() - cached.timestamp < TWELVE_HOURS_MS) {
          renderBullionRates(cached.rates, cached.isLive === true);
          return;
        }
      }
    } catch {
      // Ignore storage read errors
    }

    const headers = { 'x-access-token': GOLD_API_KEY };
    try {
      const [goldRes, silverRes] = await Promise.all([
        fetch('https://www.goldapi.io/api/XAU/INR', { headers }),
        fetch('https://www.goldapi.io/api/XAG/INR', { headers })
      ]);

      if (!goldRes.ok || !silverRes.ok) {
        throw new Error('GoldAPI quota or HTTP error');
      }

      const [goldData, silverData] = await Promise.all([goldRes.json(), silverRes.json()]);

      if (
        typeof goldData.price_gram_24k !== 'number' ||
        typeof goldData.price_gram_22k !== 'number' ||
        typeof goldData.price_gram_18k !== 'number' ||
        typeof silverData.price_gram_24k !== 'number'
      ) {
        throw new Error('Incomplete GoldAPI payload');
      }

      const liveRates = {
        gold24k: Math.round(goldData.price_gram_24k * 10),
        gold22k: Math.round(goldData.price_gram_22k * 10),
        gold18k: Math.round(goldData.price_gram_18k * 10),
        silver1kg: Math.round(silverData.price_gram_24k * 1000)
      };

      renderBullionRates(liveRates, true);

      try {
        localStorage.setItem(
          BULLION_CACHE_KEY,
          JSON.stringify({ timestamp: Date.now(), rates: liveRates, isLive: true })
        );
      } catch {
        // Ignore storage write errors
      }
    } catch {
      renderBullionRates(FALLBACK_RATES, false);
    }
  }

  initBullionRates();

  const header = document.getElementById('siteHeader');
  const curtain = document.getElementById('pageCurtain');
  const pages = document.querySelectorAll('.page');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link, .footer-links a, .brand-logo');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');

  let currentPage = 'home';
  let isTransitioning = false;

  // ==================== 1. HEADER FADE ON SCROLL (FIRST PAGE) ====================
  function updateHeaderState() {
    const scrollY = window.scrollY || window.pageYOffset;

    if (currentPage === 'home') {
      header.classList.remove('solid');
      if (scrollY > 90 && !mobileNav.classList.contains('open')) {
        header.classList.add('faded');
      } else {
        header.classList.remove('faded');
      }
    } else {
      header.classList.remove('faded');
      header.classList.add('solid');
    }
  }

  window.addEventListener('scroll', updateHeaderState, { passive: true });

  // ==================== 2. ANIMATED PAGE SWITCHING ====================
  function switchPage(targetPage, scrollTargetId = null) {
    if (!targetPage) return;
    const targetSection = document.getElementById(`page-${targetPage}`);
    if (!targetSection) return;

    // Close mobile drawer if open
    mobileNav.classList.remove('open');
    mobileMenuBtn.classList.remove('open');
    mobileMenuBtn.setAttribute('aria-expanded', 'false');

    if (targetPage === currentPage) {
      if (scrollTargetId) {
        const el = document.getElementById(scrollTargetId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (isTransitioning) return;
    isTransitioning = true;

    // Curtain sweep animation
    curtain.classList.remove('leaving');
    curtain.classList.add('entering');

    setTimeout(() => {
      pages.forEach((p) => p.classList.remove('active'));
      targetSection.classList.add('active');
      currentPage = targetPage;

      // Update active nav links
      document.querySelectorAll('[data-page]').forEach((link) => {
        link.classList.toggle('active', link.dataset.page === targetPage);
      });

      if (window.location.hash !== `#${targetPage}`) {
        history.pushState({ page: targetPage }, '', `#${targetPage}`);
      }

      window.scrollTo(0, 0);
      updateHeaderState();
      observeScrollReveals();

      curtain.classList.remove('entering');
      curtain.classList.add('leaving');

      setTimeout(() => {
        curtain.classList.remove('leaving');
        isTransitioning = false;

        if (scrollTargetId) {
          const el = document.getElementById(scrollTargetId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 420);
    }, 360);
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const target = link.dataset.page;
      if (target) {
        e.preventDefault();
        switchPage(target);
      }
    });
  });

  document.querySelectorAll('[data-goto]').forEach((el) => {
    el.addEventListener('click', () => {
      switchPage(el.dataset.goto);
    });
  });

  function goToBookingSection() {
    switchPage('home', 'appointmentSection');
  }

  document.getElementById('headerBookBtn')?.addEventListener('click', goToBookingSection);
  document.getElementById('heroBookBtn')?.addEventListener('click', goToBookingSection);
  document.getElementById('ownerBookBtn')?.addEventListener('click', goToBookingSection);
  document.querySelector('.mobile-book-btn')?.addEventListener('click', goToBookingSection);

  // Mobile Menu Toggle
  mobileMenuBtn.addEventListener('click', () => {
    const isOpen = mobileNav.classList.toggle('open');
    mobileMenuBtn.classList.toggle('open', isOpen);
    mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    updateHeaderState();
  });

  // Handle initial hash & browser back/forward
  function syncFromHash() {
    const hash = window.location.hash.replace('#', '');
    const valid = ['home', 'gallery', 'reviews', 'owner', 'contact'];
    if (valid.includes(hash) && hash !== currentPage) {
      pages.forEach((p) => p.classList.remove('active'));
      document.getElementById(`page-${hash}`)?.classList.add('active');
      currentPage = hash;
      document.querySelectorAll('[data-page]').forEach((l) => {
        l.classList.toggle('active', l.dataset.page === hash);
      });
      updateHeaderState();
    }
  }
  window.addEventListener('popstate', syncFromHash);
  syncFromHash();

  // ==================== 3. SCROLL REVEAL OBSERVER ====================
  function observeScrollReveals() {
    const reveals = document.querySelectorAll('.reveal-on-scroll');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => observer.observe(el));
  }
  observeScrollReveals();

  // ==================== 4. CURSOR MOVE EFFECTS ON IMAGES ====================
  const customCursor = document.getElementById('customCursor');
  const cursorLabel = document.getElementById('cursorLabel');
  const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (supportsHover && customCursor) {
    document.addEventListener('mousemove', (e) => {
      customCursor.classList.add('active');
      customCursor.style.left = `${e.clientX}px`;
      customCursor.style.top = `${e.clientY}px`;
    });

    document.addEventListener('mouseleave', () => {
      customCursor.classList.remove('active');
    });
  }

  const tiltCards = document.querySelectorAll('.tilt-card');
  tiltCards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      if (!supportsHover) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = ((y - centerY) / centerY) * -6;
      const rotateY = ((x - centerX) / centerX) * 6;

      card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
      card.style.setProperty('--mx', `${(x / rect.width) * 100}%`);
      card.style.setProperty('--my', `${(y / rect.height) * 100}%`);

      if (customCursor) {
        customCursor.classList.add('cursor-image');
        cursorLabel.textContent = card.classList.contains('ugc-card') ? 'VIEW' : 'EXPLORE';
      }
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      if (customCursor) {
        customCursor.classList.remove('cursor-image');
        cursorLabel.textContent = '';
      }
    });
  });

  // ==================== 5. GALLERY FILTERS & LIGHTBOX ====================
  const filterBtns = document.querySelectorAll('.filter-btn');
  const ugcCards = document.querySelectorAll('.ugc-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;

      ugcCards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.style.display = match ? 'block' : 'none';
      });
    });
  });

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxDesc = document.getElementById('lightboxDesc');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxBookBtn = document.getElementById('lightboxBookBtn');

  ugcCards.forEach((card) => {
    card.addEventListener('click', () => {
      const img = card.querySelector('img');
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxTitle.textContent = card.dataset.title || '';
      lightboxDesc.textContent = card.dataset.desc || '';
      lightbox.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    });
  });

  function closeLightbox() {
    lightbox.classList.add('hidden');
    document.body.style.overflow = '';
  }

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !lightbox.classList.contains('hidden')) closeLightbox();
  });

  lightboxBookBtn?.addEventListener('click', () => {
    closeLightbox();
    goToBookingSection();
  });

  // ==================== 6. APPOINTMENT BOOKING (UDAY JEWELLERS) ====================
  const apptDateInput = document.getElementById('apptDate');
  if (apptDateInput) {
    const today = new Date().toISOString().split('T')[0];
    apptDateInput.min = today;
    apptDateInput.value = today;
  }

  const apptForm = document.getElementById('appointmentForm');
  const bookingConfirmation = document.getElementById('bookingConfirmation');
  const confName = document.getElementById('confName');
  const confSummary = document.getElementById('confSummary');
  const dispatchStatus = document.getElementById('dispatchStatus');
  const whatsappDispatchLink = document.getElementById('whatsappDispatchLink');
  const emailDispatchLink = document.getElementById('emailDispatchLink');
  const bookAnotherBtn = document.getElementById('bookAnotherBtn');

  apptForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('custName').value.trim();
    const contact = document.getElementById('custPhone').value.trim();
    const date = document.getElementById('apptDate').value;
    const time = document.getElementById('apptTime').value;
    const jewelryType = document.getElementById('jewelryType').value;
    const notes = document.getElementById('apptNotes').value.trim();

    if (!name || !contact || !date || !time || !jewelryType) {
      alert('Please fill in your name, contact, date, time, and jewellery type.');
      return;
    }

    const messageText = [
      `New Appointment Request — Uday Jewellers (Uday's Made)`,
      `----------------------------------------`,
      `Name: ${name}`,
      `Customer Contact: ${contact}`,
      `Date: ${date}`,
      `Time: ${time}`,
      `Jewellery Type: ${jewelryType}`,
      `Notes: ${notes || 'None'}`,
      `Showroom: Maujpur Main Road, Uday Jewellers`
    ].join('\n');

    // Prepare WhatsApp & Email dispatch links
    const waUrl = `https://wa.me/91${SHOP_PHONE}?text=${encodeURIComponent(messageText)}`;
    const mailUrl = `mailto:${SHOP_EMAIL}?subject=${encodeURIComponent(`Uday Jewellers Appointment: ${name} (${date} at ${time})`)}&body=${encodeURIComponent(messageText)}`;

    whatsappDispatchLink.href = waUrl;
    emailDispatchLink.href = mailUrl;

    confName.textContent = name;
    confSummary.innerHTML = `
      <strong>Shop:</strong> Uday Jewellers (Maujpur Main Road)<br>
      <strong>Date:</strong> ${date}<br>
      <strong>Time:</strong> ${time}<br>
      <strong>Jewellery Type:</strong> ${jewelryType}<br>
      <strong>Your Contact:</strong> ${contact}
      ${notes ? `<br><strong>Notes:</strong> ${notes}` : ''}
    `;

    const submitBtn = document.getElementById('submitApptBtn');
    const origBtnText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending Appointment...';
    }

    // Silent JSON POST to Web3Forms
    try {
      const resp = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          access_key: 'dc54d605-4b15-4e91-a461-ad18f4592021',
          subject: 'New Showroom Appointment - Uday Jewellers',
          from_name: "Uday's Made — Uday Jewellers",
          Name: name,
          'Mobile/Email': contact,
          'Preferred Date': date,
          'Preferred Time': time,
          'Jewellery Type': jewelryType,
          'Special Requests': notes || 'None'
        })
      });

      const result = await resp.json();

      if (resp.ok && result.success) {
        apptForm.classList.add('hidden');
        bookingConfirmation.classList.remove('hidden');
        dispatchStatus.textContent = `✓ Appointment sent to ${SHOP_EMAIL}! Tap below to also send via WhatsApp (+91 ${SHOP_PHONE}).`;
      } else {
        apptForm.classList.add('hidden');
        bookingConfirmation.classList.remove('hidden');
        dispatchStatus.textContent = `Ready to send! Use the WhatsApp (+91 ${SHOP_PHONE}) or Email (${SHOP_EMAIL}) button below.`;
      }
    } catch {
      apptForm.classList.add('hidden');
      bookingConfirmation.classList.remove('hidden');
      dispatchStatus.textContent = `Ready to send! Use the WhatsApp (+91 ${SHOP_PHONE}) or Email (${SHOP_EMAIL}) button below.`;
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origBtnText;
      }
    }
  });

  bookAnotherBtn?.addEventListener('click', () => {
    bookingConfirmation.classList.add('hidden');
    apptForm.classList.remove('hidden');
    apptForm.reset();
    if (apptDateInput) {
      apptDateInput.value = new Date().toISOString().split('T')[0];
    }
  });
})();
