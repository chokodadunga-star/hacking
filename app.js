// Ethical Hacking Course Interactive Features
// ============================================
// Pure Canvas 2D Particle Network (no external dependencies)

// Canvas Particle Network Background
let canvas, ctx, particles = [];
let mouseX = 0, mouseY = 0;
let windowHalfX = window.innerWidth / 2;
let windowHalfY = window.innerHeight / 2;
let animationId = null;
const PARTICLE_COUNT = 150;
const CONNECTION_DISTANCE = 120;

function initCanvas() {
  canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  ctx = canvas.getContext('2d');
  resize();

  // Create particles
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(createParticle());
  }

  document.addEventListener('mousemove', onMouseMove);
  window.addEventListener('resize', resize);

  animate();
}

function createParticle() {
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.3,
    vy: (Math.random() - 0.5) * 0.3,
    radius: Math.random() * 1.5 + 0.5,
    baseY: Math.random() * canvas.height,
    phase: Math.random() * Math.PI * 2
  };
}

function onMouseMove(event) {
  mouseX = event.clientX;
  mouseY = event.clientY;
}

function resize() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  windowHalfX = canvas.width / 2;
  windowHalfY = canvas.height / 2;
}

function animate() {
  if (!ctx || !canvas) return;

  animationId = requestAnimationFrame(animate);

  // Clear with semi-transparent background for trail effect
  ctx.fillStyle = 'rgba(10, 10, 15, 0.15)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const time = Date.now() * 0.001;

  // Update and draw particles
  particles.forEach((p, i) => {
    // Wave motion
    p.y = p.baseY + Math.sin(time * 0.8 + p.phase + p.x * 0.002) * 30;

    // Mouse attraction
    const dx = mouseX - p.x;
    const dy = mouseY - p.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 200) {
      const force = (200 - dist) / 200 * 0.02;
      p.vx += dx * force;
      p.vy += dy * force;
    }

    // Apply velocity with damping
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.98;
    p.vy *= 0.98;

    // Wrap around edges
    if (p.x < -50) { p.x = canvas.width + 50; p.baseY = Math.random() * canvas.height; }
    if (p.x > canvas.width + 50) { p.x = -50; p.baseY = Math.random() * canvas.height; }
    if (p.y < -50) p.y = canvas.height + 50;
    if (p.y > canvas.height + 50) p.y = -50;

    // Draw particle
    const opacity = 0.4 + Math.sin(time * 2 + p.phase) * 0.3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(204, 255, 0, ${opacity})`;
    ctx.shadowColor = '#ccff00';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  // Draw connections
  drawConnections(time);
}

function drawConnections(time) {
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const p1 = particles[i];
      const p2 = particles[j];

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < CONNECTION_DISTANCE) {
        const opacity = (1 - dist / CONNECTION_DISTANCE) * 0.15;
        const pulse = Math.sin(time * 1.5 + (p1.x + p2.x) * 0.01) * 0.5 + 0.5;

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = `rgba(204, 255, 0, ${opacity * pulse})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }
}

// Terminal Demo
const terminalCommands = {
  'nmap': 'Scanning target 192.168.1.1...\nPort 22: Open\nPort 80: Open\nPort 443: Open\n\nAll 3 ports open. Service versions: SSH-2.0, HTTP/1.1, HTTPS/1.1',
  'whois': 'Domain: example.com\nCreated: 2020-01-01\nExpires: 2025-12-31\nOwner: Example Corp\n\nDomain registered 5 years ago. Active.',
  'dig': ';; Got answer: \n;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 12345\n;; QUESTION SECTION:\n;; example.com. IN A\n;; ANSWER SECTION:\n;; example.com. 86400 IN A 93.184.216.34\n;; AUTHORITY SECTION:\n;; example.com. 86400 IN NS ns1.cloudflare.com.',
  'ls': 'total 8\n-rw-r--r-- 1 user users 1234 Jan 15 10:30 file1.txt\n-rw-r--r-- 1 user users 5678 Jan 15 10:31 file2.txt\n-rw-r--r-- 1 user users 91011 Jan 15 10:32 file3.txt',
  'msfconsole': 'msf > use exploit/multi/http/apache_mod_cgi_bash_env_exec\nmsf exploit(Apache_mod_cgi_bash_env_exec) > set RHOST 192.168.1.1\nmsf exploit(Apache_mod_cgi_bash_env_exec) > run\n\n[*] Started reverse TCP handler on 0.0.0.0:4444\n[*] Apache mod cgi bash env exec exploit against 192.168.1.1\n[*] Sending exploit...\n[*] Exploit succeeded: Command: whoami\n[*] Command output: www-data',
  'clear': 'Terminal cleared',
  'help': 'Available commands: nmap, whois, dig, ls, msfconsole, clear'
};

function handleTerminalInput(input) {
  const outputDiv = document.getElementById('terminal-output');
  if (!outputDiv) return;

  const inputVal = input.trim().toLowerCase();

  if (!inputVal) return;

  // Add user command
  outputDiv.innerHTML += `<div class="terminal-line prompt">$ ${input}</div>`;

  // Clear command handled first (clears actual terminal output)
  if (inputVal === 'cls' || inputVal === 'clear') {
    outputDiv.innerHTML = '';
    outputDiv.innerHTML += `<div class="terminal-line output">Terminal cleared</div>`;
  } else if (terminalCommands[inputVal]) {
    const response = terminalCommands[inputVal];
    outputDiv.innerHTML += `<div class="terminal-line output">${response}</div>`;
  } else {
    outputDiv.innerHTML += `<div class="terminal-line error">Command not found: ${input}</div>`;
  }

  // Auto-scroll
  outputDiv.scrollTop = outputDiv.scrollHeight;

  setTimeout(() => {
    outputDiv.scrollTop = outputDiv.scrollHeight;
  }, 100);
}

const terminalInput = document.getElementById('terminal-input');
if (terminalInput) {
  terminalInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      const input = this.value;
      handleTerminalInput(input);
      this.value = '';
    }
  });
}

// Navigation toggle for mobile
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.querySelector('.nav-links');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', function() {
    this.classList.toggle('active');
    navLinks.classList.toggle('active');
  });

  // Close mobile menu when clicking nav links
  const navAnchorLinks = navLinks.querySelectorAll('a');
  navAnchorLinks.forEach(link => {
    link.addEventListener('click', function() {
      navToggle.classList.remove('active');
      navLinks.classList.remove('active');
    });
  });

  // Close mobile menu when clicking outside
  document.addEventListener('click', function(e) {
    if (!navToggle.contains(e.target) && !navLinks.contains(e.target)) {
      navToggle.classList.remove('active');
      navLinks.classList.remove('active');
    }
  });
}

// Scroll reveal animations
const revealElements = document.querySelectorAll('.reveal-card');
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

revealElements.forEach(el => observer.observe(el));

// Terminal auto-run sequence on load
const demoCommands = ['help', 'nmap', 'whois', 'dig', 'ls', 'msfconsole'];
let demoIndex = 0;

function runNextDemoCommand() {
  if (demoIndex < demoCommands.length) {
    handleTerminalInput(demoCommands[demoIndex]);
    demoIndex++;
    setTimeout(runNextDemoCommand, 1500);
  }
}

setTimeout(runNextDemoCommand, 800);

// Curriculum Tab Switching
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

function switchTab(tabName) {
  tabButtons.forEach(btn => {
    btn.classList.remove('active');
  });

  tabContents.forEach(content => {
    content.classList.remove('active');
  });

  const activeBtn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
  const activeContent = document.getElementById(`tab-${tabName}`);

  if (activeBtn) activeBtn.classList.add('active');
  if (activeContent) activeContent.classList.add('active');
}

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    switchTab(btn.dataset.tab);
  });
});

// Countdown Timers
function updateCountdown(endDate, timerId) {
  const now = new Date();
  const diff = endDate - now;

  if (diff <= 0) {
    const timerEl = document.getElementById(timerId);
    if (timerEl) timerEl.innerHTML = 'EXPIRED';
    return;
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  const daysEl = document.getElementById(`${timerId}-days`);
  const hoursEl = document.getElementById(`${timerId}-hours`);
  const minsEl = document.getElementById(`${timerId}-mins`);
  const secsEl = document.getElementById(`${timerId}-secs`);

  if (daysEl) daysEl.textContent = String(days).padStart(2, '0');
  if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
  if (minsEl) minsEl.textContent = String(minutes).padStart(2, '0');
  if (secsEl) secsEl.textContent = String(seconds).padStart(2, '0');
}

// CTA countdown (ends in 2 days for demo)
const ctaEndDate = new Date('2026-12-12T23:59:59');
setInterval(() => updateCountdown(ctaEndDate, 'timer'), 1000);
updateCountdown(ctaEndDate, 'timer');

// Stat counters animation
const statNumbers = document.querySelectorAll('.stat-number');
let statsAnimated = false;

function animateStats() {
  if (statsAnimated) return;
  statsAnimated = true;

  statNumbers.forEach(el => {
    const targetText = el.dataset.count;
    const duration = 2000;
    const isDecimal = targetText.includes('.');
    const end = isDecimal ? parseFloat(targetText) : parseInt(targetText.replace(/[^0-9]/g, ''), 10);

    let startTime = null;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const current = progress * end;

      if (isDecimal) {
        el.textContent = current.toFixed(1);
      } else {
        el.textContent = Math.floor(current);
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = targetText;
      }
    }

    requestAnimationFrame(step);
  });
}

// Observe stats section - using more reliable detection
function checkStatsVisibility() {
  const statsSection = document.querySelector('.hero-stats');
  if (!statsSection || statsAnimated) return;

  const rect = statsSection.getBoundingClientRect();
  const isVisible = rect.top < window.innerHeight && rect.bottom > 0;

  if (isVisible) {
    animateStats();
  }
}

// Check on load and scroll
checkStatsVisibility();
window.addEventListener('scroll', checkStatsVisibility, { passive: true });
window.addEventListener('resize', checkStatsVisibility);

// Also use IntersectionObserver as backup
const statsObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateStats();
      statsObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '50px' });

const statsSectionEl = document.querySelector('.hero-stats');
if (statsSectionEl) {
  statsObserver.observe(statsSectionEl);
}

// Smooth Scroll
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (!href || href === '#') return;

    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (href === '#buy') finishBuyJump(target);
    }
    // If target doesn't exist, let browser handle it normally
  });
});

// After a buy button scrolls to the payment form:
// 1. If something above the form changed height during the scroll (fonts loading,
//    animations), nudge the form back to the top once.
// 2. On computers, put the cursor in the email box. Not on phones/tablets:
//    the keyboard would pop up over the form.
function finishBuyJump(target) {
  const emailInput = document.getElementById('email');
  let phaseStart = performance.now();
  let lastY = -1;
  let stillFrames = 0;
  let corrected = false;

  function check() {
    const y = window.scrollY;
    stillFrames = Math.abs(y - lastY) < 1 ? stillFrames + 1 : 0;
    lastY = y;
    const elapsed = performance.now() - phaseStart;
    const scrollStopped = (elapsed > 200 && stillFrames >= 8) || elapsed > 4000;
    if (!scrollStopped) {
      requestAnimationFrame(check);
      return;
    }

    const wantedTop = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    if (!corrected && Math.abs(target.getBoundingClientRect().top - wantedTop) > 8) {
      corrected = true;
      phaseStart = performance.now();
      stillFrames = 0;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      requestAnimationFrame(check);
      return;
    }

    const formVisible = emailInput && emailInput.offsetParent !== null; // hidden after payment
    if (formVisible && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      emailInput.focus({ preventScroll: true });
    }
  }
  requestAnimationFrame(check);
}

// Theme toggle
const themeToggle = document.createElement('button');
themeToggle.innerHTML = '🌓';
themeToggle.style.cssText = `
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: var(--primary);
  border: none;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  cursor: pointer;
  z-index: 9999;
  font-size: 1.2rem;
`;
themeToggle.addEventListener('click', () => {
  const root = document.documentElement;
  if (root.dataset.theme === 'dark') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', 'dark');
  }
});
document.body.appendChild(themeToggle);

// Checkout Form Handler with Razorpay
const checkoutForm = document.getElementById('checkout-form');
if (checkoutForm) {
  checkoutForm.addEventListener('submit', function(e) {
    e.preventDefault();
    e.stopPropagation();

    const email = document.getElementById('email').value;
    const name = document.getElementById('name').value;
    const paymentMethod = document.querySelector('input[name="payment"]:checked')?.value || 'upi';
    const payBtn = document.getElementById('pay-btn');

    // Validate form
    if (!email || !name) {
      alert('Please fill in all required fields');
      return;
    }

    // Show loading state
    payBtn.innerHTML = '<span>Processing...</span><div class="spinner"></div>';
    payBtn.disabled = true;

    // Razorpay Test Key (public; used when the server can't create an order)
    const RAZORPAY_KEY = 'rzp_test_UAM1SXwmXCfgmL';

    // Check if Razorpay is loaded
    if (typeof Razorpay === 'undefined') {
      // Wait for Razorpay to load
      console.warn('Razorpay not loaded yet, waiting...');
      let retries = 0;
      const maxRetries = 15;

      function checkRazorpay() {
        if (typeof Razorpay !== 'undefined') {
          openRazorpay();
        } else if (retries < maxRetries) {
          retries++;
          setTimeout(checkRazorpay, 200);
        } else {
          // Razorpay never loaded: don't show a success screen without a payment
          console.warn('Razorpay failed to load');
          resetButton();
          alert('Payment system failed to load. Please refresh the page and try again.');
        }
      }

      checkRazorpay();
      return;
    }

    openRazorpay();

    async function openRazorpay() {
      // Preferred: the server creates the order (fixed ₹49 price) so the payment can be
      // verified before the email is sent. If that fails for any reason (secret not set,
      // old server code, static hosting, slow network), open Razorpay directly instead.
      let order = null;
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const orderResponse = await fetch('/api/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email }),
          signal: controller.signal
        });
        clearTimeout(timeout);
        const data = await orderResponse.json().catch(() => ({}));
        if (orderResponse.ok && data.orderId && data.keyId) {
          order = data;
        } else {
          console.warn('No server order (HTTP ' + orderResponse.status + '):', data.error || 'unexpected response');
        }
      } catch (err) {
        console.warn('Order server unreachable:', err);
      }

      const options = {
        key: order ? order.keyId : RAZORPAY_KEY,
        amount: order ? order.amount : 4900, // in paise (₹49 = 4900)
        currency: order ? order.currency : 'INR',
        name: 'INVERSE MATRIX',
        description: 'Ethical Hacking Mastery Course - Lifetime Access',
        image: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">◆</text></svg>',
        handler: function(response) {
          // Payment successful
          console.log('Payment ID:', response.razorpay_payment_id);
          showSuccess(email, name, response.razorpay_payment_id, {
            orderId: response.razorpay_order_id,
            signature: response.razorpay_signature
          });
        },
        prefill: {
          name: name,
          email: email,
          contact: ''
        },
        notes: {
          course: 'Ethical Hacking Mastery',
          payment_method: paymentMethod
        },
        theme: {
          color: '#ccff00'
        },
        modal: {
          ondismiss: function() {
            // User closed the modal
            resetButton();
          }
        }
      };
      if (order) options.order_id = order.orderId;

      try {
        const rzp = new Razorpay(options);
        rzp.open();
      } catch (err) {
        console.error('Razorpay error:', err);
        resetButton();
        alert('Payment could not start. Please try again.\n(' + ((err && err.message) || 'Razorpay error') + ')');
      }
    }
  });
}

// Ensure checkout section anchor links work properly
document.querySelectorAll('a[href="#checkout"]').forEach(link => {
  link.addEventListener('click', function(e) {
    e.preventDefault();
    const target = document.getElementById('checkout');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

function showSuccess(email, name, paymentId = null, paymentProof = {}) {
  const checkoutForm = document.getElementById('checkout-form');
  const checkoutSuccess = document.getElementById('checkout-success');
  const successEmail = document.getElementById('success-email');
  const emailConfirmInput = document.getElementById('email-confirm');
  const confirmEmailBtn = document.getElementById('confirm-email-btn');

  checkoutForm.classList.add('hidden');
  checkoutSuccess.classList.remove('hidden');
  successEmail.textContent = email;

  // Pre-fill the confirmation input with the payment email
  if (emailConfirmInput) {
    emailConfirmInput.value = email;
  }

  // Handle email confirmation
  if (confirmEmailBtn) {
    confirmEmailBtn.onclick = function() {
      const confirmedEmail = emailConfirmInput.value.trim();
      if (!confirmedEmail) {
        alert('Please enter an email address');
        return;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(confirmedEmail)) {
        alert('Please enter a valid email address');
        return;
      }

      // Update the displayed email
      successEmail.textContent = confirmedEmail;

      // Store order in localStorage with confirmed email
      const orderData = {
        email: confirmedEmail,
        name,
        date: new Date().toISOString(),
        amount: 49,
        paymentId: paymentId || 'demo_' + Date.now()
      };
      try {
        localStorage.setItem('hacklab_order', JSON.stringify(orderData));
      } catch (err) {
        console.warn('Order not saved in this browser:', err); // must not stop the email
      }

      sendCourseEmail(confirmedEmail);
    };

    // Send the email from the server (Resend key stays in .env, not here)
    const sendCourseEmail = function(confirmedEmail) {
      const emailStatus = document.getElementById('email-status');
      confirmEmailBtn.disabled = true;
      confirmEmailBtn.textContent = 'Sending...';
      emailStatus.textContent = '';
      emailStatus.className = 'email-status';

      const request = () => fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true, // finish sending even if the buyer closes the page
        body: JSON.stringify({
          email: confirmedEmail,
          name,
          paymentId,
          orderId: paymentProof.orderId,
          signature: paymentProof.signature
        })
      });
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

      // Phones often drop the connection for a moment when coming back from a UPI
      // app, so try again twice before showing an error.
      request()
        .catch(() => wait(2000).then(request))
        .catch(() => wait(4000).then(request))
        .then(async (response) => {
          // Only the real server replies { ok: true }. A static host answers
          // 200 with an empty body, which must not count as "sent".
          const data = await response.json().catch(() => ({}));
          if (response.ok && data.ok) return;
          throw new Error(data.error || 'Could not send the email. Please try again.');
        })
        .then(() => {
          emailStatus.textContent = '✓ Email sent! Check your inbox and Spam folder. Wrong address? Fix it above and tap Send Again.';
          emailStatus.classList.add('success');
          confirmEmailBtn.disabled = false;
          confirmEmailBtn.textContent = 'Send Again';
        })
        .catch((err) => {
          const reason = err instanceof TypeError
            ? 'Could not reach the server. Please try again.'
            : err.message;
          // Someone who has paid must always have a way to get their access
          const help = ' If it keeps failing, email ethicalinverse@gmail.com or DM @inversematrlx on Instagram' +
            (paymentId ? ' with your payment ID: ' + paymentId : '.');
          emailStatus.textContent = reason + help;
          emailStatus.classList.add('error');
          confirmEmailBtn.disabled = false;
          confirmEmailBtn.textContent = 'Try Again';
        });
    };

    // Send it straight away, without waiting for the buyer to click anything
    confirmEmailBtn.click();
  }
}

function resetButton() {
  const payBtn = document.getElementById('pay-btn');
  payBtn.innerHTML = '<span>Pay ₹49 &amp; Get Instant Access</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';
  payBtn.disabled = false;
}

// Reduced motion support
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReducedMotion) {
  document.body.classList.add('reduced-motion');
  const style = document.createElement('style');
  style.textContent = `
    * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
    .scanlines { animation: none; }
    .terminal-window { animation: none; }
  `;
  document.head.appendChild(style);
}

// Initialize on load
window.addEventListener('load', initCanvas);

console.log('Ethical Hacking Course app initialized');