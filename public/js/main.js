/**
 * Ereto Namunyak CBO - Main Public Client Controller
 * Handles dynamic content fetching, mobile navigation, toast alerts,
 * gallery lightbox, and site-wide interactivity.
 */

// Escape admin-entered text before it is placed into innerHTML templates.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

// Only allow http(s) and site-relative URLs for images/links coming from the database.
function safeUrl(value, fallback = '') {
  const url = String(value ?? '').trim();
  return /^(https?:\/\/|\/(?!\/))/i.test(url) ? url : fallback;
}

// Global Toast Notification Helper
function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  const toastType = ['success', 'error', 'warning', 'info'].includes(type) ? type : 'success';
  toast.className = `toast ${toastType}`;

  let iconClass = 'fa-check-circle';
  if (toastType === 'error') iconClass = 'fa-exclamation-circle';
  else if (toastType === 'warning') iconClass = 'fa-exclamation-triangle';
  else if (toastType === 'info') iconClass = 'fa-info-circle';

  const icon = document.createElement('i');
  icon.className = `fas ${iconClass} toast-icon`;
  const messageElement = document.createElement('div');
  messageElement.className = 'toast-message';
  messageElement.textContent = String(message ?? '');
  toast.append(icon, messageElement);

  container.appendChild(toast);

  // Trigger animation
  setTimeout(() => toast.classList.add('show'), 10);

  // Auto remove
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4500);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('print-receipt')?.addEventListener('click', () => window.print());

  // 1. Mobile Navigation Drawer Toggle
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav-drawer');
  const mobileBackdrop = document.getElementById('mobile-nav-backdrop');
  const mobileClose = document.getElementById('mobile-nav-close');

  function openMobileNav() {
    if (mobileNav) mobileNav.classList.add('open');
    if (mobileBackdrop) mobileBackdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileNav() {
    if (mobileNav) mobileNav.classList.remove('open');
    if (mobileBackdrop) mobileBackdrop.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (mobileToggle) mobileToggle.addEventListener('click', openMobileNav);
  if (mobileClose) mobileClose.addEventListener('click', closeMobileNav);
  if (mobileBackdrop) mobileBackdrop.addEventListener('click', closeMobileNav);

  // 2. Navbar Scrolled State
  const header = document.querySelector('.site-header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header?.classList.add('scrolled');
    } else {
      header?.classList.remove('scrolled');
    }
  }, { passive: true });

  // 3. Highlight Current Nav Link
  const currentPath = window.location.pathname;
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPath || (currentPath === '/' && href === 'index.html') || (href && currentPath.endsWith(href))) {
      link.classList.add('active');
    }
  });

  // 4. Load Website Settings (Dynamic phone, email, hero text, stats)
  function normalizePhoneDigits(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.startsWith('254')) return digits;
    if (digits.startsWith('0')) return '254' + digits.slice(1);
    return digits;
  }

  function setHeroTitle(el, value) {
    // Keep the highlighted "Dignity" styling when the saved title contains that word.
    el.textContent = '';
    const match = /dignity/i.exec(value);
    if (!match) {
      el.textContent = value;
      return;
    }
    const highlight = document.createElement('span');
    highlight.className = 'highlight';
    highlight.textContent = match[0];
    el.append(
      document.createTextNode(value.slice(0, match.index)),
      highlight,
      document.createTextNode(value.slice(match.index + match[0].length))
    );
  }

  function applySettingToElement(el, key, value) {
    if (key === 'hero_title') {
      setHeroTitle(el, value);
    } else {
      el.textContent = value;
    }

    // Keep link targets in sync with the displayed phone number / email.
    if (el.tagName === 'A') {
      if (key === 'contact_email') {
        el.setAttribute('href', `mailto:${value}`);
      } else if (key === 'contact_phone') {
        const digits = normalizePhoneDigits(value);
        const href = el.getAttribute('href') || '';
        el.setAttribute('href', href.startsWith('tel:') ? `tel:+${digits}` : `https://wa.me/${digits}`);
      }
    }
  }

  async function loadDynamicSettings() {
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' });
      const data = await res.json();
      if (data.success && data.data) {
        const s = data.data;

        // Apply dynamically to elements with data-setting attribute
        document.querySelectorAll('[data-setting]').forEach(el => {
          const key = el.getAttribute('data-setting');
          const value = s[key];
          if (value !== undefined && value !== null && String(value).trim() !== '') {
            applySettingToElement(el, key, String(value).trim());
          }
        });

        // Update stats if present on homepage
        [['stats_trees', 'stat-trees'], ['stats_students', 'stat-students'],
         ['stats_women', 'stat-women']].forEach(([key, id]) => {
          const el = document.getElementById(id);
          const value = s[key];
          if (el && value !== undefined && value !== null && String(value).trim() !== '') {
            el.setAttribute('data-target', String(value).trim());
          }
        });

        if (window.initGsapCounters) {
          window.initGsapCounters();
        }
      }
    } catch (err) {
      console.warn('[Settings Load Notice]', err.message);
    }
  }
  loadDynamicSettings();

  // 5. Load Featured Projects
  const projectsContainer = document.getElementById('projects-container');
  if (projectsContainer) {
    loadProjects(projectsContainer);
  }

  // 6. Load Mission Pillars
  const missionContainer = document.getElementById('mission-pillars-container');
  if (missionContainer) {
    loadMissionPillars(missionContainer);
  }

  // 7. Load Team Members
  const teamContainer = document.getElementById('team-members-container');
  if (teamContainer) {
    loadTeam(teamContainer);
  }

  // 8. Load News Articles
  const newsContainer = document.getElementById('news-articles-container');
  if (newsContainer) {
    loadNews(newsContainer);
  }

  // 9. Load Events
  const eventsContainer = document.getElementById('events-container');
  if (eventsContainer) {
    loadEvents(eventsContainer);
  }

  // 10. Load Photo Gallery
  const galleryContainer = document.getElementById('gallery-items-container');
  if (galleryContainer) {
    loadGallery(galleryContainer, 'all');
  }

  // 11. Newsletter Subscription AJAX
  const newsletterForms = document.querySelectorAll('.newsletter-form');
  newsletterForms.forEach(form => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = form.querySelector('input[type="email"]');
      if (!emailInput || !emailInput.value) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
      }

      try {
        const res = await fetch('/api/forms/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailInput.value.trim() })
        });
        const data = await res.json();
        if (data.success) {
          showToast(data.message || 'Subscribed successfully!', 'success');
          form.reset();
        } else {
          showToast(data.message || 'Subscription failed.', 'error');
        }
      } catch (err) {
        showToast('Unable to connect to server. Please try again.', 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
        }
      }
    });
  });

  // 12. Lightbox Setup
  setupLightbox();
});

/**
 * Load Projects Dynamically into a Container
 */
async function loadProjects(container, category = 'all', search = '') {
  const requestId = String((Number(container.dataset.requestId) || 0) + 1);
  container.dataset.requestId = requestId;

  container.innerHTML = `
    <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
      <i class="fas fa-circle-notch fa-spin fa-2x" style="color: var(--primary);"></i>
      <p style="margin-top: 12px; color: var(--text-muted);">Loading projects from database...</p>
    </div>
  `;

  try {
    let url = '/api/projects';
    const limit = container.getAttribute('data-limit');
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit);
    if (category && category !== 'all') params.append('category', category);
    if (search.trim()) params.append('search', search.trim());

    if (params.toString()) url += `?${params.toString()}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
    const data = await res.json();
    if (container.dataset.requestId !== requestId) return;

    if (!data.success || !data.data || data.data.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px; background: #f8faf9; border-radius: 16px;">
          <i class="fas fa-folder-open fa-3x" style="color: #cbd5e0; margin-bottom: 15px;"></i>
          <h3>No projects found</h3>
          <p style="color: var(--text-muted);">Projects matching this criteria will appear here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = '';
    data.data.forEach(p => {
      const coverImage = p.cover_image || '/images/environment-conservation.jpeg';
      const categoryName = p.category_name || 'Community Outreach';
      const projectTitle = container.id === 'projects-container'
        ? p.title.replace(/\bmaasai\b/gi, '').replace(/\s+/g, ' ').trim()
        : p.title;

      const card = document.createElement('div');
      card.className = 'project-card';
      card.innerHTML = `
        <div class="project-card-image">
          <img src="${escapeHtml(safeUrl(coverImage, '/images/environment-conservation.jpeg'))}" alt="${escapeHtml(projectTitle)}" loading="lazy">
          <span class="project-badge-cat">${escapeHtml(categoryName)}</span>
        </div>
        <div class="project-card-body">
          <div class="project-location">
            <i class="fas fa-map-marker-alt" style="color: var(--primary);"></i>
            <span>${escapeHtml(p.location)}</span>
          </div>
          <h3 class="project-title">
            <a href="/project-detail.html?slug=${encodeURIComponent(p.slug)}">${escapeHtml(projectTitle)}</a>
          </h3>
          <p class="project-desc">${escapeHtml(p.short_description)}</p>

          <div class="project-card-footer">
            <a href="/project-detail.html?slug=${encodeURIComponent(p.slug)}" class="btn btn-outline btn-sm">
              Learn More <i class="fas fa-arrow-right"></i>
            </a>
            <a href="/donate.html?project=${encodeURIComponent(p.id)}" class="btn btn-secondary btn-sm">
              <i class="fas fa-heart"></i> Donate
            </a>
          </div>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    if (container.dataset.requestId === requestId) {
      container.innerHTML = `<p style="color: red; text-align: center;">Failed to load projects: ${escapeHtml(err.message)}</p>`;
    }
  }
}

/**
 * Load Mission Pillars
 */
async function loadMissionPillars(container) {
  const fallbackPillars = [
    ['Church Empowerment Programs', 'Strengthening church communities through faith-based leadership, fellowship, service, and grassroots empowerment.', 'fa-church'],
    ['Gender Equality', 'Promoting equal rights, representation, opportunity, and dignity for women, men, girls, and boys.', 'fa-scale-balanced'],
    ['Persons With Special Needs Empowerment Programs', 'Advancing inclusion, dignity, mobility support, rehabilitation, and equal opportunities for persons with special needs.', 'fa-wheelchair'],
    ['Environmental Conservation and Climate Change Initiatives', 'Protecting natural ecosystems, restoring biodiversity, planting indigenous trees, and strengthening community climate resilience.', 'fa-seedling'],
    ['Education and Youth Empowerment Programs', 'Expanding access to education, scholarships, vocational skills, digital literacy, leadership, and youth opportunities.', 'fa-graduation-cap'],
    ['Women Empowerment Programs', 'Supporting women through leadership, financial literacy, cooperative enterprise, skills development, and economic independence.', 'fa-female']
  ].map(([title, description, icon]) => ({ title, description, icon }));

  const renderPillars = (pillars) => {
    container.innerHTML = '';
    const limit = parseInt(container.getAttribute('data-limit'), 10);
    (limit > 0 ? pillars.slice(0, limit) : pillars).forEach(m => {
      const card = document.createElement('div');
      card.className = 'pillar-card';
      card.innerHTML = `
        <div class="pillar-icon-box">
          <i class="fas ${escapeHtml(String(m.icon || 'fa-seedling').replace(/[^a-z0-9 _-]/gi, ''))}"></i>
        </div>
        <h3 class="pillar-title">${escapeHtml(m.title)}</h3>
        <p class="pillar-text">${escapeHtml(m.description)}</p>
      `;
      container.appendChild(card);
    });
  };

  try {
    const res = await fetch('/api/mission');
    if (!res.ok) {
      renderPillars(fallbackPillars);
      return;
    }
    const data = await res.json();
    if (!data.success || !Array.isArray(data.data)) {
      renderPillars(fallbackPillars);
      return;
    }
    // A successful but empty response means the admin removed/hid every pillar:
    // respect that instead of silently re-showing the built-in defaults.
    if (data.data.length === 0) {
      container.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; color: var(--text-muted);">Our programme areas will be published here soon.</p>';
      return;
    }
    renderPillars(data.data);
  } catch (err) {
    console.error('Mission load error', err);
    renderPillars(fallbackPillars);
  }
}

/**
 * Load Team Members
 */
async function loadTeam(container) {
  const searchInput = document.getElementById('team-search-input');
  const departmentFilter = document.getElementById('team-department-filter');
  const resultsCount = document.getElementById('team-results-count');

  try {
    const res = await fetch('/api/team');
    if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
    const data = await res.json();
    if (!data.success || !Array.isArray(data.data)) {
      throw new Error(data.message || 'Invalid team response.');
    }

    const uniqueMembers = new Map();
    data.data.forEach(member => {
      const key = String(member.name || '').trim().toLowerCase();
      if (key && !uniqueMembers.has(key)) uniqueMembers.set(key, member);
    });
    const members = [...uniqueMembers.values()];
    if (departmentFilter) {
      const departments = [...new Set(members.map(member => member.department).filter(Boolean))].sort();
      departments.forEach(department => {
        const option = document.createElement('option');
        option.value = department;
        option.textContent = department;
        departmentFilter.appendChild(option);
      });
    }

    function renderTeam() {
      const query = (searchInput?.value || '').trim().toLowerCase();
      const selectedDepartment = departmentFilter?.value || '';
      const filteredMembers = members.filter(member => {
        const searchableText = [member.name, member.role, member.department, member.bio]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return searchableText.includes(query) &&
          (!selectedDepartment || member.department === selectedDepartment);
      });

      container.innerHTML = '';
      filteredMembers.forEach(member => {
        const card = document.createElement('div');
        card.className = 'team-card';
        card.innerHTML = `
          <div class="team-photo-wrap">
            <img src="${escapeHtml(safeUrl(member.photo_url, '/images/peter-shuel-founder.jpeg'))}" alt="${escapeHtml(member.name)}" loading="lazy"
              onerror="this.onerror=null;this.src='/images/peter-shuel-founder.jpeg';">
          </div>
          <div class="team-body">
            <h3 class="team-name">${escapeHtml(member.name)}</h3>
            <p class="team-role">${escapeHtml(member.role)}</p>
            <p class="team-bio">${escapeHtml(member.bio || '')}</p>
            <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 8px;">
              ${member.email ? `<a href="mailto:${escapeHtml(member.email)}" style="color: var(--primary);"><i class="fas fa-envelope"></i> ${escapeHtml(member.email)}</a>` : ''}
            </div>
          </div>
        `;
        container.appendChild(card);
      });

      if (resultsCount) {
        resultsCount.textContent = filteredMembers.length
          ? `Showing ${filteredMembers.length} of ${members.length} team members.`
          : 'No team members match your search.';
      }
      if (filteredMembers.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.textContent = 'Try a different name, role, or department.';
        emptyMessage.style.gridColumn = '1 / -1';
        emptyMessage.style.textAlign = 'center';
        container.appendChild(emptyMessage);
      }
    }

    searchInput?.addEventListener('input', renderTeam);
    departmentFilter?.addEventListener('change', renderTeam);
    renderTeam();
  } catch (err) {
    console.error('Team load error', err);
    if (resultsCount) resultsCount.textContent = 'Unable to load team members. Please try again later.';
    container.innerHTML = '<p style="grid-column: 1 / -1; text-align: center;">Team members could not be loaded.</p>';
  }
}

/**
 * Load News
 */
async function loadNews(container) {
  try {
    const limit = container.getAttribute('data-limit');
    let url = '/api/news';
    if (limit) url += `?limit=${limit}`;

    const res = await fetch(url);
    const data = await res.json();
    if (!data.success || !data.data) return;

    container.innerHTML = '';
    if (data.data.length === 0) {
      container.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; color: var(--text-muted);">No news stories have been published yet.</p>';
      return;
    }
    data.data.forEach(n => {
      const dateStr = new Date(n.published_at || n.created_at).toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
      const card = document.createElement('div');
      card.className = 'project-card';
      card.id = n.slug;
      card.innerHTML = `
        <div class="project-card-image" style="height: 200px;">
          <img src="${escapeHtml(safeUrl(n.cover_image, '/images/environment-conservation.jpeg'))}" alt="${escapeHtml(n.title)}" loading="lazy">
        </div>
        <div class="project-card-body">
          <span style="font-size: 0.8rem; color: var(--text-muted);"><i class="far fa-calendar-alt"></i> ${escapeHtml(dateStr)} &bull; ${escapeHtml(n.author || 'Ereto')}</span>
          <h3 class="project-title" style="margin-top: 8px; font-size: 1.15rem;">
            <a href="/news.html#${encodeURIComponent(n.slug)}">${escapeHtml(n.title)}</a>
          </h3>
          <p class="project-desc">${escapeHtml(n.summary)}</p>
          <div class="project-card-footer" style="padding-top: 12px;">
            <a href="/news.html#${encodeURIComponent(n.slug)}" class="btn btn-outline btn-sm">
              Read Story <i class="fas fa-arrow-right"></i>
            </a>
          </div>
        </div>
      `;
      container.appendChild(card);
    });

    if (window.location.pathname === '/news.html' && window.location.hash) {
      const targetFragment = window.location.hash.slice(1);
      const targetCard = Array.from(container.children).find(card =>
        card.id === targetFragment || encodeURIComponent(card.id) === targetFragment
      );
      if (targetCard) targetCard.scrollIntoView();
    }
  } catch (err) {
    console.error('News load error', err);
  }
}

/**
 * Load Events
 */
async function loadEvents(container) {
  try {
    const res = await fetch('/api/events');
    const data = await res.json();
    if (!data.success || !data.data) return;

    container.innerHTML = '';
    if (data.data.length === 0) {
      container.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; color: var(--text-muted);">No upcoming events right now. Please check back soon.</p>';
      return;
    }
    data.data.forEach(e => {
      const card = document.createElement('div');
      card.className = 'pillar-card';
      card.style.borderLeft = '4px solid var(--secondary)';
      card.innerHTML = `
        <div style="display: flex; gap: 14px; margin-bottom: 12px; font-size: 0.85rem; color: var(--primary); font-weight: 700;">
          <span><i class="far fa-calendar"></i> ${escapeHtml(e.event_date)}</span>
          <span><i class="far fa-clock"></i> ${escapeHtml(e.event_time || '')}</span>
        </div>
        <h3 class="pillar-title" style="font-size: 1.25rem;">${escapeHtml(e.title)}</h3>
        <p class="pillar-text" style="margin-bottom: 16px;">${escapeHtml(e.description)}</p>
        <div style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 18px;">
          <i class="fas fa-map-marker-alt" style="color: var(--primary);"></i> ${escapeHtml(e.location)}
        </div>
        <a href="${escapeHtml(safeUrl(e.registration_link, '/join.html'))}" class="btn btn-primary btn-sm">Register / RSVP</a>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error('Events load error', err);
  }
}

/**
 * Load Gallery with Filter Category
 */
async function loadGallery(container, category = 'all', skip = 0) {
  try {
    let url = '/api/gallery';
    if (category && category !== 'all') url += `?category=${encodeURIComponent(category)}`;

    const res = await fetch(url);
    const data = await res.json();
    if (!data.success || !data.data) return;

    container.innerHTML = '';
    if (data.data.length === 0) {
      container.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; color: var(--text-muted);">No photos have been added to this gallery yet.</p>';
      return;
    }
    data.data.slice(skip).forEach(g => {
      const item = document.createElement('div');
      item.className = 'gallery-item';
      item.setAttribute('data-img', g.image_url);
      item.setAttribute('data-title', g.title);
      item.setAttribute('data-desc', g.description || '');
      item.innerHTML = `
        <img src="${escapeHtml(safeUrl(g.image_url, '/images/environment-conservation.jpeg'))}" alt="${escapeHtml(g.title)}" loading="lazy">
        <div class="gallery-overlay">
          <h4>${escapeHtml(g.title)}</h4>
          <p>${escapeHtml(g.category || 'Community')}</p>
        </div>
      `;
      container.appendChild(item);
    });
  } catch (err) {
    console.error('Gallery load error', err);
  }
}

/**
 * Lightbox Modal functionality
 */
function setupLightbox() {
  let modal = document.getElementById('lightbox-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'lightbox-modal';
    modal.className = 'lightbox-modal';
    modal.innerHTML = `
      <div class="lightbox-content">
        <button class="lightbox-close" id="lightbox-close-btn">&times;</button>
        <img id="lightbox-img" src="" alt="" style="width: 100%; max-height: 70vh; object-fit: contain; background: #000;">
        <div style="padding: 20px;">
          <h3 id="lightbox-title" style="margin-bottom: 6px;"></h3>
          <p id="lightbox-desc" style="color: var(--text-muted); font-size: 0.95rem;"></p>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  const closeBtn = document.getElementById('lightbox-close-btn');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => modal.classList.remove('open'));
  }
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });

  document.addEventListener('click', (e) => {
    const galleryItem = e.target.closest('.gallery-item');
    if (galleryItem) {
      const img = galleryItem.getAttribute('data-img');
      const title = galleryItem.getAttribute('data-title');
      const desc = galleryItem.getAttribute('data-desc');

      document.getElementById('lightbox-img').src = img;
      document.getElementById('lightbox-title').innerText = title || '';
      document.getElementById('lightbox-desc').innerText = desc || '';
      modal.classList.add('open');
    }
  });
}
