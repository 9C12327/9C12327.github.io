import { ALBUM_GRADIENTS, GALLERY_ALBUMS, GALLERY_PAGE_SIZE } from "./config.js";
import { state } from "./state.js";
import { escapeHTML, isSafeUrl, renderMediaHTML, slugify } from "./utils.js";

function renderPhotoCard(photo, idx) {
  const albumInfo = GALLERY_ALBUMS[photo.album] || { label: "Album", icon: "📸" };
  return `
    <article class="photo-card reveal" data-photo-idx="${idx}" tabindex="0" role="button" aria-label="Xem ảnh: ${escapeHTML(photo.title)}">
      ${renderMediaHTML(photo, true)}
      <div class="photo-overlay">
        <span class="photo-album-tag">${albumInfo.icon} ${escapeHTML(albumInfo.label)}</span>
        <div class="photo-caption">
          <strong>${escapeHTML(photo.title)}</strong>
          <span>${escapeHTML(photo.credit || "Lớp C1")} • ${escapeHTML(photo.date || "")}</span>
        </div>
      </div>
    </article>
  `;
}

export function renderHomeGalleryPreview() {
  const previewEl = document.getElementById("home-gallery-preview");
  const previewPhotos = state.photos.slice(0, 4);
  previewEl.innerHTML = previewPhotos.map((p, i) => renderPhotoCard(p, i)).join("");
  previewEl.querySelectorAll("[data-photo-idx]").forEach(card => {
    card.addEventListener("click", () =>
      openLightbox(previewPhotos, Number(card.dataset.photoIdx))
    );
  });
}

export function renderGalleryView(observeReveals) {
  const counts = { all: state.photos.length };
  Object.keys(GALLERY_ALBUMS).forEach(k => {
    counts[k] = state.photos.filter(p => p.album === k).length;
  });

  const filtersEl = document.getElementById("album-filters");
  filtersEl.innerHTML = `
    <button class="pill ${state.album === "all" ? "active" : ""}" data-album="all">
      Tất cả <span class="pill-count">${counts.all}</span>
    </button>
    ${Object.entries(GALLERY_ALBUMS)
      .map(
        ([k, v]) => `
      <button class="pill ${state.album === k ? "active" : ""}" data-album="${k}">
        ${v.icon} ${v.label} <span class="pill-count">${counts[k]}</span>
      </button>
    `
      )
      .join("")}
  `;
  filtersEl.querySelectorAll("[data-album]").forEach(btn => {
    btn.addEventListener("click", () => {
      state.album = btn.dataset.album;
      state.galleryLimit = GALLERY_PAGE_SIZE;
      history.replaceState(
        null,
        "",
        state.album === "all" ? "#album" : `#album/${state.album}`
      );
      renderGalleryView(observeReveals);
    });
  });

  const filtered = state.photos.filter(p => state.album === "all" || p.album === state.album);
  const visible = filtered.slice(0, state.galleryLimit);

  document.getElementById("photo-count").textContent = `${filtered.length} bức ảnh`;
  const grid = document.getElementById("gallery-grid");

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <div style="font-size:2.4rem; margin-bottom:8px;">📷</div>
        <h3 style="margin:0 0 6px; color:var(--text);">Album này chưa có ảnh</h3>
        <p style="margin:0;">Bấm nút <b>Đóng góp ảnh</b> để thêm khoảnh khắc đầu tiên nhé!</p>
      </div>`;
    document.getElementById("gallery-load-more").innerHTML = "";
    return;
  }

  grid.innerHTML = visible.map((p, i) => renderPhotoCard(p, i)).join("");
  grid.querySelectorAll("[data-photo-idx]").forEach(card => {
    card.addEventListener("click", () =>
      openLightbox(filtered, Number(card.dataset.photoIdx))
    );
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(filtered, Number(card.dataset.photoIdx));
      }
    });
  });

  const moreEl = document.getElementById("gallery-load-more");
  if (filtered.length > state.galleryLimit) {
    const remain = filtered.length - state.galleryLimit;
    moreEl.innerHTML = `<button class="action-btn" id="btn-load-more">Xem thêm ảnh (${remain} ảnh còn lại)</button>`;
    document.getElementById("btn-load-more").addEventListener("click", () => {
      state.galleryLimit += GALLERY_PAGE_SIZE;
      renderGalleryView(observeReveals);
    });
  } else {
    moreEl.innerHTML = "";
  }

  if (typeof observeReveals === "function") observeReveals();
}

function renderLightboxSlide() {
  const photo = state.lightboxList[state.lightboxIndex];
  if (!photo) return;
  const content = document.getElementById("lightbox-content");
  const safeGradient = photo.gradient || "linear-gradient(135deg, #2563eb, #7c3aed)";
  const icon = photo.coverIcon || GALLERY_ALBUMS[photo.album]?.icon || "📸";
  const src = (photo.image || photo.thumb || "").trim();
  const hasUrl = isSafeUrl(src);

  content.style.background = safeGradient;
  if (hasUrl) {
    content.innerHTML = `
      <div class="lightbox-fallback"><span>${icon}</span><small>Đang tải ảnh...</small></div>
      <img src="${escapeHTML(src)}" alt="${escapeHTML(photo.title)}" decoding="async"
           onerror="this.remove();" />
    `;
  } else {
    content.innerHTML = `
      <div class="lightbox-fallback">
        <span>${icon}</span>
        <small>Chưa gắn link ảnh thật cho mục này. Dán link ảnh vào <code>photos.json</code> để hiển thị ảnh sắc nét nhé!</small>
      </div>
    `;
  }

  document.getElementById("lightbox-title").textContent = photo.title || "";
  document.getElementById("lightbox-sub").textContent = `${
    GALLERY_ALBUMS[photo.album]?.label || "Album"
  } • ${photo.credit || "Lớp C1"} • ${photo.date || ""}`;
  document.getElementById("lightbox-counter").textContent = `${
    state.lightboxIndex + 1
  } / ${state.lightboxList.length}`;

  const rawBtn = document.getElementById("lightbox-open-raw");
  if (hasUrl) {
    rawBtn.href = src;
    rawBtn.style.display = "inline-flex";
  } else {
    rawBtn.style.display = "none";
  }
}

export function openLightbox(list, index) {
  if (!list.length) return;
  state.lightboxList = list;
  state.lightboxIndex = (index + list.length) % list.length;
  const modal = document.getElementById("lightbox-modal");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  renderLightboxSlide();
}

export function closeLightbox() {
  const modal = document.getElementById("lightbox-modal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

export function stepLightbox(delta) {
  if (!state.lightboxList.length) return;
  state.lightboxIndex =
    (state.lightboxIndex + delta + state.lightboxList.length) %
    state.lightboxList.length;
  renderLightboxSlide();
}

export function buildDraftPhoto() {
  const title = document.getElementById("photo-title").value.trim();
  const album = document.getElementById("photo-album").value;
  const credit = document.getElementById("photo-credit").value.trim() || "Thành viên C1";
  const image = document.getElementById("photo-image").value.trim();
  const thumb = document.getElementById("photo-thumb").value.trim() || image;
  const now = new Date();

  return {
    id: `${slugify(title)}-${Date.now().toString().slice(-4)}`,
    album,
    title,
    credit,
    date: `${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`,
    thumb,
    image,
    gradient: ALBUM_GRADIENTS[album],
    coverIcon: GALLERY_ALBUMS[album]?.icon || "📸"
  };
}

export function bindLightboxEvents() {
  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  document.getElementById("lightbox-prev").addEventListener("click", () => stepLightbox(-1));
  document.getElementById("lightbox-next").addEventListener("click", () => stepLightbox(1));
  document.getElementById("lightbox-modal").addEventListener("click", e => {
    if (e.target.id === "lightbox-modal") closeLightbox();
  });

  document.addEventListener("keydown", e => {
    if (!document.getElementById("lightbox-modal").classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  let touchStartX = 0;
  const stage = document.getElementById("lightbox-stage");
  stage.addEventListener(
    "touchstart",
    e => {
      touchStartX = e.changedTouches[0].screenX;
    },
    { passive: true }
  );
  stage.addEventListener(
    "touchend",
    e => {
      const diff = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(diff) > 45) stepLightbox(diff < 0 ? 1 : -1);
    },
    { passive: true }
  );
}
