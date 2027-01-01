import { CATEGORIES, CATEGORY_GRADIENTS } from "./config.js";
import {
  deletePostInFirestore,
  savePostToFirestore,
  signInEditor,
  signOutEditor
} from "./firebase.js";
import { state } from "./state.js";
import {
  articleToHtmlString,
  escapeHTML,
  formatHtmlReadable,
  isSafeUrl,
  sanitizeHTML,
  showToast,
  slugify
} from "./utils.js";

export function updateEditorUI() {
  const loggedIn = Boolean(state.editorUser);
  const bar = document.getElementById("editor-status-bar");
  if (bar) bar.classList.toggle("show", loggedIn);

  const emailEl = document.getElementById("editor-email-label");
  if (emailEl) emailEl.textContent = state.editorUser?.email || "";

  const loginBtn = document.getElementById("open-editor-login");
  if (loginBtn) {
    loginBtn.textContent = loggedIn
      ? "🔓 Ban biên tập (Đã đăng nhập)"
      : "🔐 Đăng nhập Ban biên tập";
  }

  const editArticleBtn = document.getElementById("edit-article-btn");
  if (editArticleBtn) editArticleBtn.style.display = loggedIn ? "inline-flex" : "none";
}

function setEditorTab(tab) {
  const visualEl = document.getElementById("ed-visual");
  const sourceEl = document.getElementById("ed-source");

  if (tab === "source" && state.editorActiveTab !== "source") {
    sourceEl.value = formatHtmlReadable(visualEl.innerHTML);
  } else if (tab === "visual" && state.editorActiveTab !== "visual") {
    visualEl.innerHTML = sanitizeHTML(sourceEl.value);
  }

  state.editorActiveTab = tab;
  document
    .querySelectorAll("[data-ed-tab]")
    .forEach(b => b.classList.toggle("active", b.dataset.edTab === tab));
  document.getElementById("ed-visual-wrap").style.display = tab === "visual" ? "block" : "none";
  document.getElementById("ed-source-wrap").style.display = tab === "source" ? "block" : "none";
}

export function openArticleEditor(article = null) {
  if (!state.editorUser) {
    document.getElementById("login-modal").classList.add("open");
    return;
  }

  document.getElementById("editor-modal-title").textContent = article
    ? "✏️ Chỉnh sửa bài viết"
    : "➕ Viết bài báo mới";
  document.getElementById("ed-id").value = article?.id || "";
  document.getElementById("ed-title").value = article?.title || "";
  document.getElementById("ed-cat").value = article?.category || "tin-lop";
  document.getElementById("ed-author").value = article?.author || "Ban biên tập C1";
  document.getElementById("ed-date").value =
    article?.date || new Date().toLocaleDateString("vi-VN");
  document.getElementById("ed-readtime").value = article?.readTime || "3 phút đọc";
  document.getElementById("ed-image").value = article?.image || "";
  document.getElementById("ed-caption").value = article?.caption || "";
  document.getElementById("ed-excerpt").value = article?.excerpt || "";
  document.getElementById("ed-featured").checked = Boolean(article?.featured);

  const html = article
    ? articleToHtmlString(article)
    : "<p>Viết nội dung bài báo tại đây...</p>";
  document.getElementById("ed-visual").innerHTML = sanitizeHTML(html);
  document.getElementById("ed-source").value = formatHtmlReadable(html);
  document.getElementById("ed-delete-btn").style.display = article ? "inline-flex" : "none";

  setEditorTab("visual");
  document.getElementById("editor-modal").classList.add("open");
}

function buildEditorPostPayload() {
  const title = document.getElementById("ed-title").value.trim();
  const rawHtml =
    state.editorActiveTab === "source"
      ? document.getElementById("ed-source").value
      : document.getElementById("ed-visual").innerHTML;
  const bodyHtml = sanitizeHTML(rawHtml);
  const id =
    document.getElementById("ed-id").value.trim() ||
    `${slugify(title)}-${Date.now().toString().slice(-4)}`;
  const cat = document.getElementById("ed-cat").value;

  return {
    id,
    category: cat,
    featured: document.getElementById("ed-featured").checked,
    title,
    excerpt: document.getElementById("ed-excerpt").value.trim(),
    author: document.getElementById("ed-author").value.trim() || "Ban biên tập C1",
    date: document.getElementById("ed-date").value.trim() || new Date().toLocaleDateString("vi-VN"),
    readTime: document.getElementById("ed-readtime").value.trim() || "3 phút đọc",
    image: document.getElementById("ed-image").value.trim(),
    caption: document.getElementById("ed-caption").value.trim(),
    gradient: CATEGORY_GRADIENTS[cat],
    coverIcon: CATEGORIES[cat]?.icon || "📰",
    bodyHtml,
    updatedBy: state.editorUser?.email || "Ban biên tập",
    deleted: false
  };
}

export function bindEditorEvents({ openArticle, showHomeView }) {
  const loginModal = document.getElementById("login-modal");
  const editorModal = document.getElementById("editor-modal");

  document.getElementById("open-editor-login").addEventListener("click", () => {
    if (state.editorUser) openArticleEditor(null);
    else loginModal.classList.add("open");
  });
  document
    .getElementById("close-login-modal")
    .addEventListener("click", () => loginModal.classList.remove("open"));
  loginModal.addEventListener("click", e => {
    if (e.target === loginModal) loginModal.classList.remove("open");
  });

  document.getElementById("login-form").addEventListener("submit", async e => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const btn = document.getElementById("login-submit-btn");
    btn.disabled = true;
    btn.textContent = "Đang đăng nhập...";
    try {
      await signInEditor(email, password);
      loginModal.classList.remove("open");
      e.target.reset();
      showToast("✅ Đã đăng nhập quyền Ban biên tập!");
    } catch (err) {
      console.error(err);
      showToast("Sai email/mật khẩu hoặc chưa bật Email/Password trên Firebase!");
    } finally {
      btn.disabled = false;
      btn.textContent = "Đăng nhập";
    }
  });

  document
    .getElementById("bar-new-post")
    .addEventListener("click", () => openArticleEditor(null));
  document.getElementById("bar-logout-btn").addEventListener("click", async () => {
    await signOutEditor();
    showToast("Đã đăng xuất Ban biên tập.");
  });

  document
    .getElementById("close-editor-modal")
    .addEventListener("click", () => editorModal.classList.remove("open"));
  editorModal.addEventListener("click", e => {
    if (e.target === editorModal) editorModal.classList.remove("open");
  });

  document.querySelectorAll("[data-ed-tab]").forEach(btn => {
    btn.addEventListener("click", () => setEditorTab(btn.dataset.edTab));
  });

  document.querySelectorAll(".tb-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const visual = document.getElementById("ed-visual");
      visual.focus();
      const cmd = btn.dataset.cmd;
      if (cmd === "bold" || cmd === "italic" || cmd === "underline") {
        document.execCommand(cmd, false, null);
      } else if (cmd === "h3") {
        document.execCommand("formatBlock", false, "<h3>");
      } else if (cmd === "p") {
        document.execCommand("formatBlock", false, "<p>");
      } else if (cmd === "ul") {
        document.execCommand("insertUnorderedList", false, null);
      } else if (cmd === "quote") {
        document.execCommand("formatBlock", false, "<blockquote>");
      } else if (cmd === "callout") {
        document.execCommand(
          "insertHTML",
          false,
          `<div class="reader-callout"><strong>📌 Lưu ý:</strong> Nhập nội dung nổi bật...</div><p></p>`
        );
      } else if (cmd === "link") {
        const url = prompt("Dán đường dẫn liên kết (https://...):");
        if (url && isSafeUrl(url)) document.execCommand("createLink", false, url.trim());
      } else if (cmd === "image") {
        const url = prompt("Dán đường dẫn ảnh (images/... hoặc https://...):");
        if (url && isSafeUrl(url)) {
          const alt = prompt("Mô tả ngắn cho ảnh (không bắt buộc):") || "";
          document.execCommand(
            "insertHTML",
            false,
            `<img src="${escapeHTML(url.trim())}" alt="${escapeHTML(alt)}" loading="lazy" />`
          );
        }
      }
    });
  });

  document.getElementById("editor-form").addEventListener("submit", async e => {
    e.preventDefault();
    if (!state.editorUser) return showToast("Vui lòng đăng nhập Ban biên tập!");
    const btn = document.getElementById("ed-save-btn");
    btn.disabled = true;
    btn.textContent = "Đang lưu...";
    try {
      const payload = buildEditorPostPayload();
      await savePostToFirestore(payload);
      editorModal.classList.remove("open");
      showToast("✅ Đã lưu & xuất bản bài viết!");
      setTimeout(() => openArticle(payload.id), 200);
    } catch (err) {
      console.error(err);
      showToast(
        err?.code === "permission-denied"
          ? "Tài khoản này chưa được cấp User UID trong Firestore Rules!"
          : "Không lưu được bài viết lên Firebase."
      );
    } finally {
      btn.disabled = false;
      btn.textContent = "💾 Lưu & Xuất bản";
    }
  });

  document.getElementById("ed-delete-btn").addEventListener("click", async () => {
    const id = document.getElementById("ed-id").value.trim();
    if (!id || !confirm("Bạn chắc chắn muốn xóa bài viết này khỏi bảng tin?")) return;
    try {
      await deletePostInFirestore(id);
      editorModal.classList.remove("open");
      showToast("🗑️ Đã xóa bài viết!");
      showHomeView();
    } catch (err) {
      console.error(err);
      showToast("Không xóa được bài (kiểm tra quyền Firestore Rules).");
    }
  });

  document.getElementById("ed-copy-json-btn").addEventListener("click", async () => {
    const payload = buildEditorPostPayload();
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2) + ",");
      showToast("Đã sao chép JSON bài viết!");
    } catch {
      showToast("Không sao chép tự động được.");
    }
  });
}
