import { FIREBASE_CONFIG, STORAGE_KEYS } from "./config.js";
import { state } from "./state.js";
import { escapeHTML, formatFirestoreTime, readJSON, showToast } from "./utils.js";

export const fbState = {
  configured: Boolean(
    FIREBASE_CONFIG.apiKey &&
    !FIREBASE_CONFIG.apiKey.startsWith("YOUR_") &&
    FIREBASE_CONFIG.projectId &&
    !FIREBASE_CONFIG.projectId.startsWith("YOUR_")
  ),
  ready: false,
  loading: null,
  db: null,
  sdk: null,
  auth: null,
  authMod: null,
  unsubscribeComments: null,
  unsubscribeLikes: null,
  remoteLikesCount: 0,
  onAuthChange: null
};

export function setSyncBadge(mode, text) {
  const badge = document.getElementById("comment-sync-status");
  const label = document.getElementById("comment-sync-text");
  if (!badge || !label) return;
  badge.className = `sync-badge ${mode}`;
  label.textContent = text;
}

export async function ensureFirebase() {
  if (!fbState.configured) return false;
  if (fbState.ready) return true;
  if (fbState.loading) return fbState.loading;

  fbState.loading = (async () => {
    try {
      const [appMod, fsMod, authMod] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js"),
        import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js")
      ]);
      const app = appMod.getApps().length
        ? appMod.getApps()[0]
        : appMod.initializeApp(FIREBASE_CONFIG);

      fbState.db = fsMod.getFirestore(app);
      fbState.sdk = fsMod;
      fbState.authMod = authMod;
      fbState.auth = authMod.getAuth(app);

      authMod.onAuthStateChanged(fbState.auth, user => {
        state.editorUser = user || null;
        if (typeof fbState.onAuthChange === "function") {
          fbState.onAuthChange(state.editorUser);
        }
      });

      fbState.ready = true;
      return true;
    } catch (err) {
      console.error("Lỗi kết nối Firebase:", err);
      fbState.ready = false;
      return false;
    } finally {
      fbState.loading = null;
    }
  })();

  return fbState.loading;
}

export function detachCommentsListener() {
  if (typeof fbState.unsubscribeComments === "function") {
    fbState.unsubscribeComments();
    fbState.unsubscribeComments = null;
  }
}

export function detachLikesListener() {
  if (typeof fbState.unsubscribeLikes === "function") {
    fbState.unsubscribeLikes();
    fbState.unsubscribeLikes = null;
  }
}

export async function subscribeLikes(article) {
  detachLikesListener();
  fbState.remoteLikesCount = 0;

  const updateUI = () => {
    const countEl = document.getElementById("like-count");
    if (countEl) countEl.textContent = (article.likes || 0) + fbState.remoteLikesCount;
  };

  if (!fbState.configured || !(await ensureFirebase())) return;
  if (state.currentArticleId !== article.id) return;

  const { doc, onSnapshot } = fbState.sdk;
  fbState.unsubscribeLikes = onSnapshot(doc(fbState.db, "articles", article.id), snap => {
    if (state.currentArticleId !== article.id) return;
    fbState.remoteLikesCount = snap.exists() ? Number(snap.data().likes) || 0 : 0;
    updateUI();
  });
}

export async function toggleLikeInFirestore(articleId, isLiked) {
  if (!fbState.configured || !(await ensureFirebase())) return;
  const { doc, setDoc, increment } = fbState.sdk;
  await setDoc(
    doc(fbState.db, "articles", articleId),
    { likes: increment(isLiked ? 1 : -1) },
    { merge: true }
  );
}

function paintCommentsList(list) {
  document.getElementById("comment-count").textContent = list.length;
  const el = document.getElementById("comment-list");
  if (!list.length) {
    el.innerHTML = `<p style="color:var(--text-muted); font-size:0.88rem; margin:0;">Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ cảm nghĩ nhé!</p>`;
    return;
  }
  el.innerHTML = list
    .map(
      c => `
        <div class="comment-item">
          <div class="comment-head">
            <strong>${escapeHTML(c.author)}</strong>
            <span>${escapeHTML(c.time)}</span>
          </div>
          <p>${escapeHTML(c.text)}</p>
        </div>
      `
    )
    .join("");
}

function renderLocalComments(articleId) {
  const store = readJSON(STORAGE_KEYS.comments, {});
  paintCommentsList(store[articleId] || []);
}

export async function subscribeComments(articleId) {
  detachCommentsListener();

  if (!fbState.configured) {
    setSyncBadge("local", "Lưu cục bộ (chưa gắn Firebase)");
    document.getElementById("comment-hint").textContent =
      "Điền FIREBASE_CONFIG trong js/config.js để bật bình luận thời gian thực cho cả lớp.";
    renderLocalComments(articleId);
    return;
  }

  setSyncBadge("local", "Đang kết nối Firebase...");
  document.getElementById("comment-list").innerHTML =
    `<p style="color:var(--text-muted); font-size:0.88rem; margin:0;">Đang tải bình luận thời gian thực...</p>`;

  const ok = await ensureFirebase();
  if (state.currentArticleId !== articleId) return;

  if (!ok) {
    setSyncBadge("error", "Không kết nối được Firebase");
    renderLocalComments(articleId);
    return;
  }

  const { collection, query, orderBy, limit, onSnapshot } = fbState.sdk;
  const q = query(
    collection(fbState.db, "articles", articleId, "comments"),
    orderBy("createdAt", "desc"),
    limit(100)
  );

  fbState.unsubscribeComments = onSnapshot(
    q,
    snapshot => {
      if (state.currentArticleId !== articleId) return;
      const list = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        list.push({
          author: data.author || "Thành viên C1",
          text: data.text || "",
          time: formatFirestoreTime(data.createdAt)
        });
      });
      paintCommentsList(list);
      setSyncBadge("live", "Thời gian thực • Firebase");
      document.getElementById("comment-hint").textContent =
        "Bình luận mới sẽ tự hiện ngay trên mọi thiết bị.";
    },
    err => {
      console.error("Lỗi lắng nghe bình luận:", err);
      setSyncBadge("error", "Lỗi quyền đọc Firestore");
      renderLocalComments(articleId);
    }
  );
}

export async function submitComment(articleId, author, text) {
  const now = Date.now();
  if (now - state.lastCommentAt < 3000) {
    showToast("Bạn bình luận hơi nhanh, đợi 3 giây nhé!");
    return false;
  }

  if (fbState.configured && (await ensureFirebase())) {
    const { collection, addDoc, serverTimestamp } = fbState.sdk;
    await addDoc(collection(fbState.db, "articles", articleId, "comments"), {
      author: author.slice(0, 50),
      text: text.slice(0, 500),
      createdAt: serverTimestamp()
    });
    state.lastCommentAt = now;
    return true;
  }

  const store = readJSON(STORAGE_KEYS.comments, {});
  const list = store[articleId] || [];
  list.unshift({
    author,
    text,
    time:
      new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
      " • " +
      new Date().toLocaleDateString("vi-VN")
  });
  store[articleId] = list;
  localStorage.setItem(STORAGE_KEYS.comments, JSON.stringify(store));
  state.lastCommentAt = now;
  renderLocalComments(articleId);
  return true;
}

export async function subscribeFirestorePosts(onUpdate) {
  if (!fbState.configured || !(await ensureFirebase())) return;
  const { collection, onSnapshot } = fbState.sdk;
  onSnapshot(
    collection(fbState.db, "posts"),
    snap => {
      const nextMap = {};
      snap.forEach(docSnap => {
        const d = docSnap.data();
        nextMap[docSnap.id] = {
          ...d,
          updatedAtMs: d.updatedAt?.toMillis ? d.updatedAt.toMillis() : d.updatedAtMs || 0
        };
      });
      state.remotePostsMap = nextMap;
      if (typeof onUpdate === "function") onUpdate();
    },
    err => console.warn("Không đọc được collection posts:", err)
  );
}

export async function signInEditor(email, password) {
  const ok = await ensureFirebase();
  if (!ok) throw new Error("Chưa kết nối được Firebase");
  return fbState.authMod.signInWithEmailAndPassword(fbState.auth, email, password);
}

export async function signOutEditor() {
  if (fbState.auth && fbState.authMod) {
    await fbState.authMod.signOut(fbState.auth);
  }
}

export async function savePostToFirestore(payload) {
  await ensureFirebase();
  const { doc, setDoc, serverTimestamp } = fbState.sdk;
  await setDoc(
    doc(fbState.db, "posts", payload.id),
    { ...payload, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function deletePostInFirestore(id) {
  await ensureFirebase();
  const { doc, setDoc, serverTimestamp } = fbState.sdk;
  await setDoc(
    doc(fbState.db, "posts", id),
    { deleted: true, updatedAt: serverTimestamp() },
    { merge: true }
  );
}
