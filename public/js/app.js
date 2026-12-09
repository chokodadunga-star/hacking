/* ============================================================
   CYBERSEC ACADEMY — Main Application JavaScript
   ============================================================ */

// ============================================================
// CONFIGURATION
// ============================================================
const CONFIG = {
  apiBase: '/api',
  endpoints: {
    health: '/health',
    info: '/info',
    courses: '/courses',
    courseDetail: (id) => `/courses/${id}`,
    courseLessons: (id) => `/courses/${id}/lessons`,
    auth: {
      register: '/auth/register',
      login: '/auth/login',
      logout: '/auth/logout',
      me: '/auth/me'
    },
    enroll: (courseId) => `/enroll/${courseId}`,
    paymentVerify: '/payment/verify',
    myCourses: '/my-courses',
    myCourseProgress: (courseId) => `/my-courses/${courseId}/progress`,
    completeLesson: (courseId, lessonId) => `/my-courses/${courseId}/lesson/${lessonId}/complete`,
    admin: {
      login: '/admin/login',
      logout: '/admin/logout',
      me: '/admin/me',
      courses: '/admin/courses',
      students: '/admin/students',
      enrollments: '/admin/enrollments',
      orders: '/admin/orders',
      stats: '/admin/stats'
    }
  }
};

// ============================================================
// STATE MANAGEMENT
// ============================================================
const State = {
  user: null,
  isAdmin: false,
  token: null,
  courses: [],
  currentCourse: null,
  enrollments: [],
  toastContainer: null,

  init() {
    // login.html/register.html store the JWT under 'authToken' in localStorage.
    // Support both keys so sessions started there are recognized here.
    this.token = sessionStorage.getItem('auth_token')
      || localStorage.getItem('auth_token')
      || localStorage.getItem('authToken');
    this.isAdmin = sessionStorage.getItem('is_admin') === 'true';
    this.toastContainer = document.getElementById('toast-container');

    if (this.token) {
      this.fetchUser();
    }

    this.bindGlobalEvents();
  },

  bindGlobalEvents() {
    // Logout buttons
    document.addEventListener('click', (e) => {
      if (e.target.matches('[data-action="logout"]') || e.target.closest('[data-action="logout"]')) {
        e.preventDefault();
        this.logout();
      }
    });

    // Admin logout
    document.addEventListener('click', (e) => {
      if (e.target.matches('[data-action="admin-logout"]') || e.target.closest('[data-action="admin-logout"]')) {
        e.preventDefault();
        this.adminLogout();
      }
    });
  },

  setUser(user) {
    this.user = user;
    this.updateAuthUI();
  },

  setAdmin(isAdmin) {
    this.isAdmin = isAdmin;
    sessionStorage.setItem('is_admin', isAdmin);
    this.updateAuthUI();
  },

  setToken(token, remember = false) {
    this.token = token;
    // Write the canonical 'authToken' key (used by login/register pages) plus
    // the legacy 'auth_token' keys for backward compatibility.
    localStorage.setItem('authToken', token);
    if (remember) {
      localStorage.setItem('auth_token', token);
    } else {
      sessionStorage.setItem('auth_token', token);
    }
  },

  clearAuth() {
    this.user = null;
    this.isAdmin = false;
    this.token = null;
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('is_admin');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('authToken');
    this.updateAuthUI();
  },

  updateAuthUI() {
    const authLinks = document.querySelectorAll('[data-auth="required"]');
    const guestLinks = document.querySelectorAll('[data-auth="guest"]');
    const adminLinks = document.querySelectorAll('[data-auth="admin"]');
    const userNameElements = document.querySelectorAll('[data-user-name]');
    const userEmailElements = document.querySelectorAll('[data-user-email]');
    const enrollmentCountElements = document.querySelectorAll('[data-enrollment-count]');

    if (this.user) {
      authLinks.forEach(el => el.classList.remove('hidden'));
      guestLinks.forEach(el => el.classList.add('hidden'));
      userNameElements.forEach(el => el.textContent = this.user.name || this.user.email);
      userEmailElements.forEach(el => el.textContent = this.user.email);
    } else {
      authLinks.forEach(el => el.classList.add('hidden'));
      guestLinks.forEach(el => el.classList.remove('hidden'));
    }

    if (this.isAdmin) {
      adminLinks.forEach(el => el.classList.remove('hidden'));
    } else {
      adminLinks.forEach(el => el.classList.add('hidden'));
    }

    // Update enrollment count if available
    if (this.user && this.enrollments.length > 0) {
      enrollmentCountElements.forEach(el => el.textContent = this.enrollments.length);
    }
  },

  async fetchUser() {
    try {
      const res = await this.apiRequest('GET', CONFIG.endpoints.auth.me);
      if (res.ok) {
        const data = await res.json();
        this.setUser(data.data);
        await this.fetchEnrollments();
      } else {
        this.clearAuth();
      }
    } catch (err) {
      console.error('Failed to fetch user:', err);
      this.clearAuth();
    }
  },

  async fetchEnrollments() {
    try {
      const res = await this.apiRequest('GET', CONFIG.endpoints.myCourses);
      if (res.ok) {
        const data = await res.json();
        this.enrollments = data.data || [];
        this.updateAuthUI();
      }
    } catch (err) {
      console.error('Failed to fetch enrollments:', err);
    }
  },

  logout() {
    this.apiRequest('POST', CONFIG.endpoints.auth.logout).finally(() => {
      this.clearAuth();
      this.showToast('Logged out', 'Session terminated.', 'info');
      setTimeout(() => window.location.href = '/', 1000);
    });
  },

  adminLogout() {
    this.apiRequest('POST', CONFIG.endpoints.admin.logout).finally(() => {
      this.clearAuth();
      this.showToast('Admin logged out', 'Admin session terminated.', 'info');
      setTimeout(() => window.location.href = '/admin', 1000);
    });
  },

  // ============================================================
  // API REQUEST HELPER
  // ============================================================
  async apiRequest(method, endpoint, body = null, options = {}) {
    const url = `${CONFIG.apiBase}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token && !options.skipAuth) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const config = {
      method,
      headers,
      credentials: 'include'
    };

    if (body && method !== 'GET' && method !== 'HEAD') {
      config.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, config);

      // Handle 401 - token expired
      if (response.status === 401 && this.token) {
        this.clearAuth();
        if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
          this.showToast('Session expired', 'Please log in again.', 'warning');
          setTimeout(() => window.location.href = '/login', 1500);
        }
      }

      return response;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  },

  // ============================================================
  // TOAST NOTIFICATIONS
  // ============================================================
  showToast(title, message, type = 'info', duration = 5000) {
    if (!this.toastContainer) {
      this.toastContainer = document.getElementById('toast-container');
      if (!this.toastContainer) {
        this.toastContainer = document.createElement('div');
        this.toastContainer.id = 'toast-container';
        this.toastContainer.className = 'toast-container';
        document.body.appendChild(this.toastContainer);
      }
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        ${this.getToastIcon(type)}
      </svg>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" aria-label="Dismiss">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    `;

    toast.querySelector('.toast-close').addEventListener('click', () => {
      toast.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => toast.remove(), 300);
    });

    this.toastContainer.appendChild(toast);

    if (duration > 0) {
      setTimeout(() => {
        if (toast.parentNode) {
          toast.style.animation = 'slideIn 0.3s ease reverse';
          setTimeout(() => toast.remove(), 300);
        }
      }, duration);
    }

    return toast;
  },

  getToastIcon(type) {
    const icons = {
      success: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
      error: '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>',
      warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
      info: '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>'
    };
    return icons[type] || icons.info;
  },

  // ============================================================
  // LOADING STATES
  // ============================================================
  showLoading(element, text = 'Loading...') {
    if (!element) return;
    element.dataset.originalContent = element.innerHTML;
    element.innerHTML = `
      <span class="loading-spinner" style="width: 20px; height: 20px; margin-right: 8px;"></span>
      ${text}
    `;
    element.disabled = true;
  },

  hideLoading(element) {
    if (!element || !element.dataset.originalContent) return;
    element.innerHTML = element.dataset.originalContent;
    element.disabled = false;
    delete element.dataset.originalContent;
  },

  // ============================================================
  // FORM HANDLING
  // ============================================================
  serializeForm(form) {
    const formData = new FormData(form);
    const data = {};
    for (const [key, value] of formData.entries()) {
      if (data[key]) {
        if (!Array.isArray(data[key])) data[key] = [data[key]];
        data[key].push(value);
      } else {
        data[key] = value;
      }
    }
    return data;
  },

  showFieldError(field, message) {
    const formGroup = field.closest('.form-group');
    if (!formGroup) return;

    field.classList.add('error');
    let errorEl = formGroup.querySelector('.form-error');
    if (!errorEl) {
      errorEl = document.createElement('div');
      errorEl.className = 'form-error';
      formGroup.appendChild(errorEl);
    }
    errorEl.textContent = message;
    errorEl.classList.add('visible');
  },

  clearFieldError(field) {
    const formGroup = field.closest('.form-group');
    if (!formGroup) return;

    field.classList.remove('error');
    const errorEl = formGroup.querySelector('.form-error');
    if (errorEl) {
      errorEl.classList.remove('visible');
    }
  },

  clearFormErrors(form) {
    form.querySelectorAll('.form-input.error').forEach(el => this.clearFieldError(el));
  },

  // ============================================================
  // UTILITY FUNCTIONS
  // ============================================================
  formatPrice(price) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  },

  formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  },

  formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  },

  truncate(text, length = 100) {
    if (text.length <= length) return text;
    return text.slice(0, length).trim() + '...';
  },

  debounce(fn, delay) {
    let timeoutId;
    return (...args) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn(...args), delay);
    };
  },

  getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
  }
};

// ============================================================
// DOM READY INITIALIZATION
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  State.init();

  // Mobile nav toggle
  const navToggle = document.getElementById('navToggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', navLinks.classList.contains('open'));
    });

    // Close nav on link click
    navLinks.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Header scroll effect
  const header = document.querySelector('.header');
  if (header) {
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
      const currentScroll = window.pageYOffset;
      if (currentScroll > 50) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
      lastScroll = currentScroll;
    }, { passive: true });
  }

  // Dropdowns
  document.addEventListener('click', (e) => {
    const dropdown = e.target.closest('.dropdown');
    if (dropdown) {
      const toggle = dropdown.querySelector('.dropdown-toggle');
      if (e.target === toggle || toggle.contains(e.target)) {
        dropdown.classList.toggle('open');
      }
    } else {
      document.querySelectorAll('.dropdown.open').forEach(d => d.classList.remove('open'));
    }
  });

  // Tabs
  document.querySelectorAll('.tabs').forEach(tabContainer => {
    const buttons = tabContainer.querySelectorAll('.tab-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const panels = tabContainer.parentElement.querySelectorAll('.tab-panel');
        panels.forEach(panel => {
          panel.classList.toggle('active', panel.id === targetId);
        });
      });
    });
  });

  // Accordions
  document.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const item = header.closest('.accordion-item');
      const isOpen = item.classList.contains('open');

      // Close all others in same accordion
      const accordion = item.closest('.accordion');
      if (accordion) {
        accordion.querySelectorAll('.accordion-item').forEach(i => i.classList.remove('open'));
      }

      if (!isOpen) {
        item.classList.add('open');
      }
    });
  });

  // Reveal animations on scroll
  const revealElements = document.querySelectorAll('.reveal-card, .reveal-up, .reveal-fade');
  if (revealElements.length > 0) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    revealElements.forEach(el => observer.observe(el));
  }
});

// ============================================================
// EXPORTS FOR MODULE USAGE
// ============================================================
window.CyberSecApp = {
  State,
  CONFIG
};