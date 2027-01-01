import { renderAboutView } from "./about.js";
import {
  CATEGORIES,
  CATEGORY_GRADIENTS,
  GALLERY_ALBUMS,
  GALLERY_PAGE_SIZE,
  STORAGE_KEYS,
  UPCOMING_EVENTS
} from "./config.js";
import { bindEditorEvents, openArticleEditor, updateEditorUI } from "./editor.js";
import {
  detachCommentsListener,
  detachLikesListener,
  fbState,
  submitComment,
  subscribeComments,
  subscribeFirestorePosts,
  subscribeLikes,
  toggleLikeInFirestore
} from "./firebase.js";
import {
  bindLightboxEvents,
  buildDraftPhoto,
  renderGalleryView,
  renderHomeGalleryPreview
} from "./gallery.js";
import { loadData, mergeLocalAndRemote, state } from "./state.js";
import {
  articleToHtmlString,
  categoryBadge,
  escapeHTML,
  getInitials,
  getLikeState,
  readJSON,
  renderMediaHTML,
  sanitizeHTML,
  showToast,
  slugify
} from "./utils.js";

/* -------- HIỆU ỨNG CUỘN & THEME -------- */
let revealObserver;

function observeReveals() {
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06 }
    );
  }
  document.querySelectorAll(".reveal:not(.visible)").forEach(el => revealObserver.observe(el));
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
  const icon = document.getElementById("theme-icon");
  icon.innerHTML =
    theme === "dark"
      ? `<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>`
      : `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`;
}

/* -------- RENDER TRANG CHỦ -------- */
function renderDate() {
  const now = new Date();
  const text = now.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  document.getElementById("today-date").textContent =
    "📅 " + text.charAt(0).toUpperCase() + text.slice(1);
}

function renderTicker() {
  const track = document.getElementById("ticker-track");
  const items = state.articles
    .slice(0, 5)
    .map(
      a =>
        `<span class="ticker-item" data-open-id="${escapeHTML(a.id)}">✦ [${
          CATEGORIES[a.category]?.label || "Tin"
        }] ${escapeHTML(a.title)}</span>`
    )
    .join("");
  track.innerHTML = items + items;
  track.querySelectorAll("[data-open-id]").forEach(el => {
    el.addEventListener("click", () => openArticle(el.dataset.openId));
  });
}

function renderHero() {
  const root = document.getElementById("hero-grid");
  const featured = state.articles.filter(a => a.featured);
  const list = featured.length >= 3 ? featured.slice(0, 3) : state.articles.slice(0, 3);
  if (!list.length) {
    root.innerHTML = "";
    return;
  }

  const [main, ...sides] = list;
  root.innerHTML = `
    <article class="hero-card" data-open-id="${escapeHTML(main.id)}">
      ${renderMediaHTML(main)}
      <div class="hero-content">
        ${categoryBadge(main.category)}
        <h2>${escapeHTML(main.title)}</h2>
        <p>${escapeHTML(main.excerpt)}</p>
        <div class="meta-row">
          <span>✍️ ${escapeHTML(main.author)}</span>
          <span>•</span>
          <span>${escapeHTML(main.date)}</span>
          <span>•</span>
          <span>${escapeHTML(main.readTime)}</span>
        </div>
      </div>
    </article>
    <div class="hero-side">
      ${sides
        .map(
          item => `
        <article class="side-card" data-open-id="${escapeHTML(item.id)}">
          ${renderMediaHTML(item)}
          <div class="side-card-body">
            <div>
              ${categoryBadge(item.category)}
              <h3>${escapeHTML(item.title)}</h3>
            </div>
            <div class="meta-row">
              <span>${escapeHTML(item.date)}</span>
              <span>•</span>
              <span>${escapeHTML(item.readTime)}</span>
            </div>
          </div>
        </article>
      `
        )
        .join("")}
    </div>
  `;
  root.querySelectorAll("[data-open-id]").forEach(card => {
    card.addEventListener("click", () => openArticle(card.dataset.openId));
  });
}

function updateNavActive(activeMode) {
  document.querySelectorAll(".nav-btn").forEach(b => {
    if (activeMode === "gallery") b.classList.toggle("active", b.dataset.view === "gallery");
    else if (activeMode === "about") b.classList.toggle("active", b.dataset.view === "about");
    else b.classList.toggle("active", !b.dataset.view && b.dataset.cat === state.category);
  });
}

function renderFiltersAndSidebar() {
  const counts = { all: state.articles.length };
  Object.keys(CATEGORIES).forEach(k => {
    counts[k] = state.articles.filter(a => a.category === k).length;
  });

  const pillsEl = document.getElementById("filter-pills");
  pillsEl.innerHTML = `
    <button class="pill ${state.category === "all" ? "active" : ""}" data-cat="all">
      Tất cả <span class="pill-count">${counts.all}</span>
    </button>
    ${Object.entries(CATEGORIES)
      .map(
        ([k, v]) => `
      <button class="pill ${state.category === k ? "active" : ""}" data-cat="${k}">
        ${v.icon} ${v.label} <span class="pill-count">${counts[k]}</span>
      </button>
    `
      )
      .join("")}
  `;
  pillsEl.querySelectorAll("[data-cat]").forEach(btn => {
    btn.addEventListener("click", () => setCategory(btn.dataset.cat, true));
  });

  document.getElementById("event-list").innerHTML = UPCOMING_EVENTS.map(
    ev => `
    <div class="event-item">
      <div class="event-date"><strong>${escapeHTML(ev.day)}</strong><span>${escapeHTML(
        ev.month
      )}</span></div>
      <div class="event-info">
        <strong>${escapeHTML(ev.title)}</strong>
        <small>${escapeHTML(ev.note)}</small>
      </div>
    </div>
  `
  ).join("");

  const statsEl = document.getElementById("cat-stats");
  statsEl.innerHTML = Object.entries(CATEGORIES)
    .map(
      ([k, v]) => `
    <button class="cat-stat-row" data-cat="${k}">
      <span>${v.icon} ${v.label}</span>
      <span>${counts[k]} bài</span>
    </button>
  `
    )
    .join("");
  statsEl.querySelectorAll("[data-cat]").forEach(btn => {
    btn.addEventListener("click", () => setCategory(btn.dataset.cat, true));
  });

  updateNavActive("home");
}

function renderArticleCard(a) {
  return `
    <article class="article-card reveal" data-open-id="${escapeHTML(a.id)}">
      <div class="article-thumb">
        ${renderMediaHTML(a)}
        ${categoryBadge(a.category, "thumb-badge")}
      </div>
      <div class="article-body">
        <h3 class="article-title">${escapeHTML(a.title)}</h3>
        <p class="article-excerpt">${escapeHTML(a.excerpt)}</p>
        <div class="article-footer">
          <span class="author-mini">
            <span class="avatar-circle">${escapeHTML(getInitials(a.author))}</span>
            ${escapeHTML(a.author)}
          </span>
          <span>${escapeHTML(a.date)}</span>
        </div>
      </div>
    </article>
  `;
}

function renderGrid() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.articles.filter(a => {
    const matchCat = state.category === "all" || a.category === state.category;
    const haystack = (
      a.title +
      " " +
      a.excerpt +
      " " +
      a.author +
      " " +
      (CATEGORIES[a.category]?.label || "")
    ).toLowerCase();
    const matchSearch = !q || haystack.includes(q);
    return matchCat && matchSearch;
  });

  const heading = document.getElementById("grid-heading");
  heading.textContent =
    state.category === "all"
      ? q
        ? "Kết quả tìm kiếm"
        : "Tất cả bản tin mới nhất"
      : `Chuyên mục: ${CATEGORIES[state.category]?.label || ""}`;

  document.getElementById("result-count").textContent = `${filtered.length} bài viết`;

  const grid = document.getElementById("articles-grid");
  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <div style="font-size:2.4rem; margin-bottom:8px;">🔎</div>
        <h3 style="margin:0 0 6px; color:var(--text);">Chưa tìm thấy bài viết phù hợp</h3>
        <p style="margin:0;">Thử đổi từ khóa hoặc chọn lại chuyên mục khác nhé.</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered.map(renderArticleCard).join("");
  grid.querySelectorAll("[data-open-id]").forEach(card => {
    card.addEventListener("click", () => openArticle(card.dataset.openId));
  });
  observeReveals();
}

function rerenderArticlesUI() {
  renderTicker();
  renderHero();
  renderFiltersAndSidebar();
  renderGrid();
}

/* -------- ĐIỀU HƯỚNG GIỮA CÁC TRANG -------- */
function switchView(viewId) {
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
}

function setCategory(cat, scrollToGrid = false) {
  state.category = cat;
  showHomeView(false);
  renderFiltersAndSidebar();
  renderGrid();
  document.getElementById("mobile-nav").classList.remove("open");
  history.replaceState(null, "", cat === "all" ? "#" : `#chuyen-muc/${cat}`);
  if (scrollToGrid) {
    document.querySelector(".toolbar-section").scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function showHomeView(updateHash = true) {
  detachCommentsListener();
  detachLikesListener();
  state.currentArticleId = null;
  switchView("home-view");
  updateNavActive("home");
  document.getElementById("reading-progress").classList.remove("visible");
  document.getElementById("reading-progress").style.width = "0%";
  if (updateHash) {
    history.pushState(null, "", state.category === "all" ? "#" : `#chuyen-muc/${state.category}`);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  observeReveals();
}

function showGalleryView(albumKey = "all", pushHash = true) {
  detachCommentsListener();
  detachLikesListener();
  state.currentArticleId = null;
  state.album = albumKey === "all" || GALLERY_ALBUMS[albumKey] ? albumKey : "all";
  state.galleryLimit = GALLERY_PAGE_SIZE;
  switchView("gallery-view");
  updateNavActive("gallery");
  document.getElementById("mobile-nav").classList.remove("open");
  document.getElementById("reading-progress").classList.remove("visible");
  renderGalleryView(observeReveals);
  if (pushHash) {
    history.pushState(null, "", state.album === "all" ? "#album" : `#album/${state.album}`);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showAboutView(pushHash = true) {
  detachCommentsListener();
  detachLikesListener();
  state.currentArticleId = null;
  switchView("about-view");
  updateNavActive("about");
  document.getElementById("mobile-nav").classList.remove("open");
  document.getElementById("reading-progress").classList.remove("visible");
  renderAboutView();
  if (pushHash) history.pushState(null, "", "#gioi-thieu");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openArticle(id, pushHash = true) {
  const article = state.articles.find(a => a.id === id);
  if (!article) {
    showHomeView();
    return;
  }

  state.currentArticleId = id;
  const liked = Boolean(getLikeState()[id]);
  const likeCount = (article.likes || 0) + (liked ? 1 : 0);
  const contentHTML = sanitizeHTML(articleToHtmlString(article));

  const root = document.getElementById("article-detail-root");
  root.innerHTML = `
    <article class="reader-card">
      <div class="reader-header">
        ${categoryBadge(article.category)}
        <h1 class="reader-title">${escapeHTML(article.title)}</h1>
        <p class="reader-lead">${escapeHTML(article.excerpt)}</p>
        <div class="reader-meta-bar">
          <div class="reader-author">
            <span class="avatar-circle">${escapeHTML(getInitials(article.author))}</span>
            <div>
              <strong>${escapeHTML(article.author)}</strong>
              <span>Đăng ngày ${escapeHTML(article.date)} • ${escapeHTML(article.readTime)}</span>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="action-btn" id="edit-article-btn" style="display:none;">✏️ Sửa bài</button>
            <button class="action-btn" id="top-share-btn">🔗 Chia sẻ</button>
          </div>
        </div>
      </div>

      <div class="reader-cover">${renderMediaHTML(article)}</div>
      ${article.caption ? `<div class="reader-caption">${escapeHTML(article.caption)}</div>` : ""}

      <div class="reader-content">${contentHTML}</div>

      <div class="reader-actions">
        <div class="action-group">
          <button class="action-btn ${liked ? "liked" : ""}" id="like-btn">
            ${liked ? "❤️" : "🤍"} <span>Thích</span> (<strong id="like-count">${likeCount}</strong>)
          </button>
          <button class="action-btn" id="share-btn">📋 Sao chép link</button>
        </div>
        <button class="action-btn" id="bottom-back-btn">← Xem thêm tin khác</button>
      </div>
    </article>
  `;

  document.getElementById("like-btn").addEventListener("click", async e => {
    const store = getLikeState();
    const isLiked = !store[id];
    store[id] = isLiked;
    localStorage.setItem(STORAGE_KEYS.likes, JSON.stringify(store));

    const btn = e.currentTarget;
    btn.classList.toggle("liked", isLiked);
    const displayCount = (article.likes || 0) + fbState.remoteLikesCount + (isLiked ? 1 : -1);
    btn.innerHTML = `${isLiked ? "❤️" : "🤍"} <span>Thích</span> (<strong id="like-count">${Math.max(
      0,
      displayCount
    )}</strong>)`;

    try {
      await toggleLikeInFirestore(id, isLiked);
    } catch (err) {
      console.error("Lỗi cập nhật lượt thích:", err);
      showToast("Không cập nhật được lượt thích lên Firebase");
    }
    showToast(isLiked ? "Cảm ơn bạn đã yêu thích bài viết!" : "Đã bỏ thích bài viết");
  });

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Đã sao chép đường dẫn bài viết!");
    } catch {
      showToast("Hãy sao chép đường dẫn trên thanh địa chỉ trình duyệt nhé!");
    }
  };
  document.getElementById("share-btn").addEventListener("click", copyLink);
  document.getElementById("top-share-btn").addEventListener("click", copyLink);
  document
    .getElementById("edit-article-btn")
    .addEventListener("click", () => openArticleEditor(article));
  updateEditorUI();
  document.getElementById("bottom-back-btn").addEventListener("click", () => showHomeView());

  subscribeComments(id);
  subscribeLikes(article);

  const related = state.articles
    .filter(a => a.id !== id)
    .sort(
      (a, b) =>
        (a.category === article.category ? -1 : 1) - (b.category === article.category ? -1 : 1)
    )
    .slice(0, 3);
  const relGrid = document.getElementById("related-grid");
  relGrid.innerHTML = related.map(renderArticleCard).join("");
  relGrid.querySelectorAll("[data-open-id]").forEach(card => {
    card.addEventListener("click", () => openArticle(card.dataset.openId));
  });

  switchView("article-view");
  document.getElementById("reading-progress").classList.add("visible");
  if (pushHash) history.pushState(null, "", `#bai-viet/${id}`);
  window.scrollTo({ top: 0, behavior: "smooth" });
  observeReveals();
}

function buildDraftArticle() {
  const title = document.getElementById("new-title").value.trim();
  const cat = document.getElementById("new-cat").value;
  const author = document.getElementById("new-author").value.trim() || "Thành viên C1";
  const image = document.getElementById("new-image").value.trim();
  const excerpt = document.getElementById("new-excerpt").value.trim();
  const rawBody = document.getElementById("new-body").value.trim();
  const paragraphs = rawBody.split(/\n+/).map(p => p.trim()).filter(Boolean);

  return {
    id: `${slugify(title)}-${Date.now().toString().slice(-4)}`,
    category: cat,
    featured: false,
    title,
    excerpt,
    author,
    date: new Date().toLocaleDateString("vi-VN"),
    readTime: `${Math.max(1, Math.round(rawBody.split(/\s+/).length / 180))} phút đọc`,
    image,
    gradient: CATEGORY_GRADIENTS[cat],
    coverIcon: CATEGORIES[cat]?.icon || "📰",
    caption: "",
    likes: 1,
    content: paragraphs.map(p => escapeHTML(p))
  };
}

function handleHash() {
  const hash = window.location.hash || "";
  if (hash.startsWith("#bai-viet/")) {
    openArticle(hash.replace("#bai-viet/", ""), false);
  } else if (hash === "#album") {
    showGalleryView("all", false);
  } else if (hash.startsWith("#album/")) {
    showGalleryView(hash.replace("#album/", ""), false);
  } else if (hash.startsWith("#chuyen-muc/")) {
    const cat = hash.replace("#chuyen-muc/", "");
    if (CATEGORIES[cat]) setCategory(cat, false);
    else showHomeView(false);
  } else if (hash === "#gioi-thieu") {
    showAboutView(false);
  } else {
    showHomeView(false);
  }
}

/* -------- KHỞI CHẠY ỨNG DỤNG -------- */
async function init() {
  fbState.onAuthChange = updateEditorUI;

  await loadData(true);
  applyTheme(localStorage.getItem(STORAGE_KEYS.theme) || "light");
  renderDate();
  rerenderArticlesUI();
  renderHomeGalleryPreview();
  observeReveals();

  // Cuộn trang & thanh tiến độ đọc
  window.addEventListener(
    "scroll",
    () => {
      const scrollTop = window.scrollY;
      document.getElementById("site-header").classList.toggle("scrolled", scrollTop > 16);
      if (state.currentArticleId) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        document.getElementById("reading-progress").style.width = pct + "%";
      }
    },
    { passive: true }
  );

  // Điều hướng header, mobile & footer
  document.getElementById("brand-home").addEventListener("click", () => setCategory("all", false));
  document.getElementById("back-home").addEventListener("click", () => showHomeView());
  document.getElementById("gallery-back-home").addEventListener("click", () => showHomeView());
  document.getElementById("about-back-home")?.addEventListener("click", () => showHomeView());
  document.getElementById("footer-about-btn")?.addEventListener("click", () => showAboutView());
  document.getElementById("open-full-album").addEventListener("click", () => showGalleryView("all"));
  document.getElementById("footer-album-btn").addEventListener("click", () => showGalleryView("all"));

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.dataset.view === "gallery") showGalleryView("all");
      else if (btn.dataset.view === "about") showAboutView();
      else setCategory(btn.dataset.cat, true);
    });
  });
  document.querySelectorAll("[data-footer-cat]").forEach(btn => {
    btn.addEventListener("click", () => setCategory(btn.dataset.footerCat, true));
  });

  document.getElementById("menu-toggle").addEventListener("click", () => {
    document.getElementById("mobile-nav").classList.toggle("open");
  });

  document.getElementById("search-input").addEventListener("input", e => {
    state.search = e.target.value;
    renderGrid();
  });

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  // Form bình luận
  document.getElementById("comment-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (!state.currentArticleId) return;
    const author = document.getElementById("comment-author").value.trim();
    const text = document.getElementById("comment-text").value.trim();
    if (!author || !text) return;

    const btn = document.getElementById("comment-submit-btn");
    btn.disabled = true;
    btn.textContent = "Đang gửi...";
    try {
      const ok = await submitComment(state.currentArticleId, author, text);
      if (ok) {
        document.getElementById("comment-text").value = "";
        showToast(fbState.ready ? "Đã gửi bình luận thời gian thực!" : "Đã lưu bình luận trên máy này!");
      }
    } catch (err) {
      console.error(err);
      showToast("Không gửi được bình luận. Kiểm tra lại Security Rules của Firestore!");
    } finally {
      btn.disabled = false;
      btn.textContent = "Gửi bình luận";
    }
  });

  bindLightboxEvents();

  // Modal gửi tin mới (xem trước cục bộ)
  const composeModal = document.getElementById("compose-modal");
  document.getElementById("open-compose").addEventListener("click", () => composeModal.classList.add("open"));
  document.getElementById("sidebar-compose").addEventListener("click", () => composeModal.classList.add("open"));
  document.getElementById("close-modal").addEventListener("click", () => composeModal.classList.remove("open"));
  composeModal.addEventListener("click", e => {
    if (e.target === composeModal) composeModal.classList.remove("open");
  });

  document.getElementById("copy-json-btn").addEventListener("click", async () => {
    const draft = buildDraftArticle();
    if (!draft.title || !draft.content.length) {
      return showToast("Bạn hãy nhập tiêu đề và nội dung trước nhé!");
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(draft, null, 2) + ",");
      showToast("Đã sao chép JSON! Dán vào file articles.json để lưu cố định.");
    } catch {
      showToast("Không sao chép tự động được, vui lòng thử lại.");
    }
  });

  document.getElementById("compose-form").addEventListener("submit", e => {
    e.preventDefault();
    const draft = buildDraftArticle();
    const custom = readJSON(STORAGE_KEYS.customArticles, []);
    custom.unshift(draft);
    localStorage.setItem(STORAGE_KEYS.customArticles, JSON.stringify(custom));

    mergeLocalAndRemote();
    rerenderArticlesUI();
    e.target.reset();
    composeModal.classList.remove("open");
    showToast("🎉 Đã đăng bài viết mới lên bảng tin!");
    openArticle(draft.id);
  });

  // Modal đóng góp ảnh kỷ yếu (xem trước cục bộ)
  const photoModal = document.getElementById("photo-modal");
  document.getElementById("open-photo-modal").addEventListener("click", () => photoModal.classList.add("open"));
  document.getElementById("close-photo-modal").addEventListener("click", () => photoModal.classList.remove("open"));
  photoModal.addEventListener("click", e => {
    if (e.target === photoModal) photoModal.classList.remove("open");
  });

  document.getElementById("copy-photo-json-btn").addEventListener("click", async () => {
    const draft = buildDraftPhoto();
    if (!draft.title) return showToast("Bạn hãy nhập chú thích ảnh trước nhé!");
    try {
      await navigator.clipboard.writeText(JSON.stringify(draft, null, 2) + ",");
      showToast("Đã sao chép JSON! Dán vào file photos.json để lưu cố định.");
    } catch {
      showToast("Không sao chép tự động được, vui lòng thử lại.");
    }
  });

  document.getElementById("photo-form").addEventListener("submit", e => {
    e.preventDefault();
    const draft = buildDraftPhoto();
    const custom = readJSON(STORAGE_KEYS.customPhotos, []);
    custom.unshift(draft);
    localStorage.setItem(STORAGE_KEYS.customPhotos, JSON.stringify(custom));

    mergeLocalAndRemote();
    renderHomeGalleryPreview();
    renderGalleryView(observeReveals);
    e.target.reset();
    photoModal.classList.remove("open");
    showToast("📸 Đã thêm ảnh xem thử vào Album Kỷ Yếu!");
  });

  bindEditorEvents({ openArticle, showHomeView });

  subscribeFirestorePosts(() => {
    mergeLocalAndRemote();
    rerenderArticlesUI();
    if (state.currentArticleId) {
      const cur = state.articles.find(a => a.id === state.currentArticleId);
      if (!cur) showHomeView();
    }
  });

  window.addEventListener("hashchange", handleHash);
  if (window.location.hash) handleHash();
}

init();
