document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add('smooth');

  // Smoothed scroll value, shared by both 3D cameras below
  let currentScroll = 0;
  let targetScroll = 0;
  window.addEventListener('scroll', () => {
    targetScroll = window.scrollY;
  }, { passive: true });

  // =====================================================
  // ★ HERO TERMINAL — the lines it auto-types live here.
  //    Edit the text below to change what the terminal says.
  //    type: 'cmd' = typed slowly after a $ prompt
  //    type: 'out' = printed instantly as output
  // =====================================================
  const TERMINAL_LINES = [
    { type: 'cmd', text: 'whoami' },
    { type: 'out', text: 'student — future ethical hacker', cls: 't-dim' },
    { type: 'cmd', text: 'sudo apt update && upgrade -y' },
    { type: 'out', text: '[✓] Kali Linux lab ready — 0 errors', cls: 't-ok' },
    { type: 'cmd', text: 'nmap -sV lab.local --authorized' },
    { type: 'out', text: '[✓] 3 services found — targets owned by you', cls: 't-info' },
    { type: 'cmd', text: './start_course.sh --module 01' },
    { type: 'out', text: '[▶] Loading: Foundations & The Hacker Mindset...', cls: 't-warn' },
    { type: 'out', text: '[✓] Welcome aboard. Stay ethical.', cls: 't-ok' }
  ];

  const terminalBody = document.getElementById('terminalBody');
  if (terminalBody) {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    async function runTerminal() {
      while (true) {
        terminalBody.innerHTML = '';
        for (const line of TERMINAL_LINES) {
          const row = document.createElement('div');
          terminalBody.appendChild(row);

          if (line.type === 'cmd') {
            const prompt = document.createElement('span');
            prompt.className = 't-prompt';
            prompt.textContent = 'student@lab:~$ ';
            row.appendChild(prompt);
            const text = document.createElement('span');
            text.className = 't-cmd';
            row.appendChild(text);
            for (const ch of line.text) {
              text.textContent += ch;
              await sleep(40);
            }
            await sleep(350);
          } else {
            const out = document.createElement('span');
            out.className = line.cls || 't-dim';
            out.textContent = line.text;
            row.appendChild(out);
            await sleep(500);
          }
        }

        // blinking cursor at the end, pause, then loop again
        const cursor = document.createElement('span');
        cursor.className = 'terminal-cursor';
        terminalBody.appendChild(cursor);
        await sleep(4000);
      }
    }
    runTerminal();
  }

  // =====================================================
  // ★ COUNTDOWN — set your early-bird deadline here.
  //    Format: 'YYYY-MM-DDTHH:MM:SS' (search: OFFER_ENDS)
  // =====================================================
  const OFFER_ENDS = new Date('2026-12-31T23:59:59');

  const tDays = document.getElementById('tDays');
  if (tDays) {
    const tHours = document.getElementById('tHours');
    const tMins = document.getElementById('tMins');
    const tSecs = document.getElementById('tSecs');
    const pad = (n) => String(n).padStart(2, '0');

    function updateCountdown() {
      const diff = OFFER_ENDS - new Date();
      if (diff <= 0) {
        tDays.textContent = tHours.textContent = tMins.textContent = tSecs.textContent = '00';
        return;
      }
      tDays.textContent = pad(Math.floor(diff / 86400000));
      tHours.textContent = pad(Math.floor(diff / 3600000) % 24);
      tMins.textContent = pad(Math.floor(diff / 60000) % 60);
      tSecs.textContent = pad(Math.floor(diff / 1000) % 60);
    }
    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  // =====================================================
  // ★ MODULE TOPICS — "+ TOPICS" accordion buttons
  // =====================================================
  document.querySelectorAll('.module-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const topics = btn.nextElementSibling;
      if (!topics) return;
      const isOpen = topics.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.textContent = isOpen ? '− TOPICS' : '+ TOPICS';
    });
  });

  // =====================================================
  // ★ SCROLL PROGRESS BAR (thin green line at the top)
  // =====================================================
  const progressBar = document.getElementById('scrollProgress');
  function updateProgressBar() {
    if (!progressBar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    progressBar.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateProgressBar, { passive: true });
  window.addEventListener('resize', updateProgressBar);
  updateProgressBar();

  // =====================================================
  // ★ ENROLL BUTTON — Razorpay payment
  //    Key ID is fetched from backend /api/enroll endpoint
  //    Never hardcode keys in frontend!
  // =====================================================
  const enrollBtn = document.getElementById('enrollBtn');
  if (enrollBtn) {
    enrollBtn.addEventListener('click', async () => {
      try {
        if (typeof Razorpay === 'undefined') {
          alert('Payment gateway is still loading. Please wait a few seconds and try again.');
          return;
        }

        // Check if user is logged in via token in localStorage
        const token = localStorage.getItem('authToken');
        if (!token) {
          alert('Please log in to enroll. Redirecting to login...');
          window.location.href = '/login';
          return;
        }

        // Create order on backend (returns keyId, orderId, amount)
        const res = await fetch('/api/enroll/course-001', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401) {
            alert('Session expired. Please log in again.');
            localStorage.removeItem('authToken');
            window.location.href = '/login';
            return;
          }
          alert(data.meta?.message || 'Failed to create order. Please try again.');
          return;
        }

        const { keyId, razorpayOrderId, amount, course } = data.data;

        const options = {
          key: keyId,
          amount: amount, // already in paise from backend
          currency: 'INR',
          name: 'InverseStore',
          description: course?.title || 'Ethical Hacking Mastery — Lifetime Access',
          order_id: razorpayOrderId,
          theme: { color: '#38BDF8' },
          handler: async function (response) {
            // Verify payment on backend
            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: data.data.orderId
              })
            });

            const verifyData = await verifyRes.json();
            if (verifyRes.ok) {
              alert('✅ Payment successful!\n\nWelcome to the course! Access granted.');
              window.location.href = '/dashboard';
            } else {
              alert('❌ Payment verification failed: ' + (verifyData.meta?.message || 'Please contact support.'));
            }
          },
          modal: {
            ondismiss: function () {
              console.log('Checkout closed without paying.');
            }
          }
        };
        const rzp = new Razorpay(options);
        rzp.on('payment.failed', function (response) {
          alert('❌ Payment failed: ' + (response.error && response.error.description ? response.error.description : 'Please try again.'));
        });
        rzp.open();
      } catch (err) {
        console.error(err);
        alert('Something went wrong while starting the payment. Please try again.');
      }
    });
  }

  // =====================================================
  // Scroll reveal for cards (3D rise-in)
  // =====================================================
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -80px 0px' });

  document.querySelectorAll('.reveal-card').forEach((el) => revealObserver.observe(el));

  // =====================================================
  // Section titles / subtitles reveal on scroll
  // =====================================================
  const textObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        textObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('.section-title, .section-sub').forEach((el) => textObserver.observe(el));

  // =====================================================
  // Stats counters — count up when the stats row scrolls in
  // =====================================================
  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      statObserver.unobserve(entry.target);
      const stat = entry.target;
      const target = parseInt(stat.getAttribute('data-count'), 10);
      const step = target / 120; // ~2 seconds at 60fps
      let current = 0;
      const timer = setInterval(() => {
        current += step;
        if (current >= target) {
          stat.textContent = target + '+';
          clearInterval(timer);
        } else {
          stat.textContent = Math.floor(current);
        }
      }, 16);
    });
  }, { threshold: 0.4 });

  document.querySelectorAll('.stat-value').forEach((stat) => statObserver.observe(stat));

  // =====================================================
  // Mobile nav toggle
  // =====================================================
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.querySelector('.nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });
    navLinks.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => navLinks.classList.remove('active'));
    });
  }

  // =====================================================
  // Nav darkens after scrolling a bit
  // =====================================================
  const nav = document.querySelector('nav');
  window.addEventListener('scroll', () => {
    if (!nav) return;
    if (window.scrollY > 50) {
      nav.style.background = 'rgba(11, 15, 25, 0.98)';
      nav.style.boxShadow = '0 4px 30px rgba(0, 0, 0, 0.5)';
    } else {
      nav.style.background = 'rgba(11, 15, 25, 0.9)';
      nav.style.boxShadow = 'none';
    }
  }, { passive: true });

  // =====================================================
  // Hero 3D network (Three.js) — green connected particles
  // =====================================================
  const heroCanvas = document.getElementById('hero-canvas');
  if (heroCanvas && typeof THREE !== 'undefined') {
    const heroScene = new THREE.Scene();
    heroScene.fog = new THREE.FogExp2(0x0B0F19, 0.002);

    const heroCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    heroCamera.position.z = 15;

    const heroRenderer = new THREE.WebGLRenderer({ canvas: heroCanvas, alpha: true, antialias: true });
    heroRenderer.setSize(window.innerWidth, window.innerHeight);
    heroRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const particleCount = 100;
    const posArray = new Float32Array(particleCount * 3);
    const driftPhase = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      posArray[i * 3] = (Math.random() - 0.5) * 30;
      posArray[i * 3 + 1] = (Math.random() - 0.5) * 18;
      posArray[i * 3 + 2] = (Math.random() - 0.5) * 30;
      driftPhase[i] = Math.random() * Math.PI * 2;
    }
    const particlesGeometry = new THREE.BufferGeometry();
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.15,
      color: 0x38BDF8,
      transparent: true,
      opacity: 0.8
    });
    heroScene.add(new THREE.Points(particlesGeometry, particleMaterial));

    // One reusable line buffer: all particle pairs if they get close
    const MAX_PAIRS = (particleCount * (particleCount - 1)) / 2;
    const linePositions = new Float32Array(MAX_PAIRS * 6);
    const linesGeometry = new THREE.BufferGeometry();
    linesGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    linesGeometry.setDrawRange(0, 0);
    const linesMesh = new THREE.LineSegments(
      linesGeometry,
      new THREE.LineBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.15 })
    );
    heroScene.add(linesMesh);

    function updateHeroLines() {
      const positions = particlesGeometry.attributes.position.array;
      let ptr = 0;
      for (let i = 0; i < particleCount; i++) {
        for (let j = i + 1; j < particleCount; j++) {
          const dx = positions[i * 3] - positions[j * 3];
          const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
          const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
          if (dx * dx + dy * dy + dz * dz < 36) { // dist < 6
            linePositions[ptr++] = positions[i * 3];
            linePositions[ptr++] = positions[i * 3 + 1];
            linePositions[ptr++] = positions[i * 3 + 2];
            linePositions[ptr++] = positions[j * 3];
            linePositions[ptr++] = positions[j * 3 + 1];
            linePositions[ptr++] = positions[j * 3 + 2];
          }
        }
      }
      linesGeometry.setDrawRange(0, ptr / 3);
      linesGeometry.attributes.position.needsUpdate = true;
    }

    // Mouse parallax
    let mouseX = 0, mouseY = 0;
    document.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX - window.innerWidth / 2) * 0.01;
      mouseY = (e.clientY - window.innerHeight / 2) * 0.01;
    });

    const heroClock = new THREE.Clock();

    function animateHero() {
      const t = heroClock.getElapsedTime();

      heroCamera.position.x += (mouseX * 0.5 - heroCamera.position.x) * 0.05;
      heroCamera.position.y += (-mouseY * 0.5 - heroCamera.position.y) * 0.05;

      // gentle vertical drift of particles
      const positions = particlesGeometry.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3 + 1] += Math.sin(t + driftPhase[i]) * 0.005;
      }
      particlesGeometry.attributes.position.needsUpdate = true;

      // scroll moves the camera through the network
      heroCamera.position.z = 15 - currentScroll * 0.003;
      heroCamera.lookAt(heroScene.position);

      updateHeroLines();
      heroRenderer.render(heroScene, heroCamera);
      requestAnimationFrame(animateHero);
    }
    animateHero();

    window.addEventListener('resize', () => {
      heroCamera.aspect = window.innerWidth / window.innerHeight;
      heroCamera.updateProjectionMatrix();
      heroRenderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // =====================================================
  // Ethos constellation (Three.js) — blue drifting stars
  // =====================================================
  const ethosCanvas = document.getElementById('ethos-canvas');
  if (ethosCanvas && typeof THREE !== 'undefined') {
    const ethosScene = new THREE.Scene();
    ethosScene.fog = new THREE.FogExp2(0x050807, 0.008);

    const ethosCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    ethosCamera.position.z = 20;

    const ethosRenderer = new THREE.WebGLRenderer({ canvas: ethosCanvas, alpha: true, antialias: true });
    ethosRenderer.setSize(window.innerWidth, window.innerHeight);
    ethosRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const ethosCount = 60;
    const ethosPosArray = new Float32Array(ethosCount * 3);
    for (let i = 0; i < ethosCount * 3; i++) {
      ethosPosArray[i] = (Math.random() - 0.5) * 35;
    }
    const ethosGeometry = new THREE.BufferGeometry();
    ethosGeometry.setAttribute('position', new THREE.BufferAttribute(ethosPosArray, 3));
    ethosScene.add(new THREE.Points(ethosGeometry, new THREE.PointsMaterial({
      size: 0.12, color: 0x38BDF8, transparent: true, opacity: 0.7
    })));

    // Constellation lines — computed once (the whole mesh rotates together)
    const ethosLinePositions = [];
    for (let i = 0; i < ethosCount; i++) {
      for (let j = i + 1; j < ethosCount; j++) {
        const dx = ethosPosArray[i * 3] - ethosPosArray[j * 3];
        const dy = ethosPosArray[i * 3 + 1] - ethosPosArray[j * 3 + 1];
        const dz = ethosPosArray[i * 3 + 2] - ethosPosArray[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < 25) { // dist < 5
          ethosLinePositions.push(
            ethosPosArray[i * 3], ethosPosArray[i * 3 + 1], ethosPosArray[i * 3 + 2],
            ethosPosArray[j * 3], ethosPosArray[j * 3 + 1], ethosPosArray[j * 3 + 2]
          );
        }
      }
    }
    const ethosLineGeometry = new THREE.BufferGeometry();
    ethosLineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(ethosLinePositions, 3));
    ethosScene.add(new THREE.LineSegments(
      ethosLineGeometry,
      new THREE.LineBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.08 })
    ));

    function animateEthos() {
      ethosScene.rotation.y += 0.001;
      ethosScene.rotation.x += 0.0005;
      ethosCamera.position.y = currentScroll * 0.008;
      ethosCamera.position.z = 20 - currentScroll * 0.002;
      ethosRenderer.render(ethosScene, ethosCamera);
      requestAnimationFrame(animateEthos);
    }
    animateEthos();

    window.addEventListener('resize', () => {
      ethosCamera.aspect = window.innerWidth / window.innerHeight;
      ethosCamera.updateProjectionMatrix();
      ethosRenderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // =====================================================
  // Shared scroll smoothing loop + constellation layering
  // =====================================================
  (function smoothScrollPhase() {
    currentScroll += (targetScroll - currentScroll) * 0.08;
    requestAnimationFrame(smoothScrollPhase);
  })();

  // Keep section content above the constellation canvas
  const canvasContainer = document.querySelector('.constellation-canvas-container');
  if (canvasContainer) {
    canvasContainer.style.zIndex = '1';
    const contentDiv = canvasContainer.nextElementSibling;
    if (contentDiv) {
      contentDiv.style.zIndex = '2';
      contentDiv.style.transform = 'translateZ(0)';
    }
  }
});
