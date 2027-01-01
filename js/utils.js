import { CATEGORIES, GALLERY_ALBUMS, STORAGE_KEYS } from "./config.js";

export function escapeHTML(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function isSafeUrl(url = "") {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return /^(https?:\/\/|\.{0,2}\/|images\/|assets\/)/i.test(trimmed);
}

export function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove("show"), 2800);
}

export function getLikeState() {
  return readJSON(STORAGE_KEYS.likes, {});
}

export function getInitials(name = "C1") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function slugify(str = "") {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 38) || "item";
}

export function sanitizeHTML(rawHtml = "") {
  if (window.DOMPurify) {
    return window.DOMPurify.sanitize(rawHtml, {
      USE_PROFILES: { html: true },
      ADD_ATTR: ["target", "rel"]
    });
  }
  return escapeHTML(rawHtml);
}

export function formatFirestoreTime(ts) {
  if (!ts) return "Vừa xong";
  const date = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return "Vừa xong";
  return (
    date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
    " • " +
    date.toLocaleDateString("vi-VN")
  );
}

export function articleToHtmlString(article) {
  if (article.bodyHtml) return article.bodyHtml;
  return (article.content || [])
    .map(block => {
      const t = String(block || "").trim();
      return t.startsWith("<") ? t : `<p>${t}</p>`;
    })
    .join("\n");
}

export function formatHtmlReadable(html = "") {
  return html
    .replace(/></g, ">\n<")
    .replace(/<\/(p|h3|blockquote|ul|ol|div)>/gi, "</$1>\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function renderMediaHTML(item, useThumb = false) {
  const safeGradient = item.gradient || "linear-gradient(135deg, #2563eb, #7c3aed)";
  const icon = item.coverIcon || CATEGORIES[item.category]?.icon || GALLERY_ALBUMS[item.album]?.icon || "📰";
  const src = useThumb && item.thumb && item.thumb.trim() ? item.thumb.trim() : (item.image || "").trim();
  const alt = item.title || "Ảnh Bảng Tin C1";

  if (isSafeUrl(src)) {
    return `
      <div class="card-media" style="background:${safeGradient}">
        <span class="art-cover-icon">${icon}</span>
        <img src="${escapeHTML(src)}" alt="${escapeHTML(alt)}" loading="lazy" decoding="async"
             onload="this.classList.add('loaded')" onerror="this.remove()" />
      </div>`;
  }
  return `
    <div class="card-media" style="background:${safeGradient}">
      <span class="art-cover-icon">${icon}</span>
    </div>`;
}

export function categoryBadge(catKey, extraClass = "") {
  const c = CATEGORIES[catKey] || { label: "Tin tức", icon: "📰", className: "cat-tin-truong" };
  return `<span class="cat-badge ${c.className} ${extraClass}">${c.icon} ${c.label}</span>`;
}
