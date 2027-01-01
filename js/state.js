import { GALLERY_PAGE_SIZE, STORAGE_KEYS } from "./config.js";
import { readJSON } from "./utils.js";

export const state = {
  category: "all",
  album: "all",
  galleryLimit: GALLERY_PAGE_SIZE,
  search: "",
  currentArticleId: null,
  articles: [],
  photos: [],
  remoteArticles: null,
  remotePhotos: null,
  remotePostsMap: {},
  lightboxList: [],
  lightboxIndex: 0,
  lastCommentAt: 0,
  editorUser: null,
  editorActiveTab: "visual"
};

export function mergePostsWithBase(baseArticles) {
  const byId = new Map();
  baseArticles.forEach(a => byId.set(a.id, a));

  Object.entries(state.remotePostsMap).forEach(([id, post]) => {
    if (post?.deleted) {
      byId.delete(id);
    } else {
      const prev = byId.get(id) || {};
      byId.set(id, { ...prev, ...post, id });
    }
  });

  const merged = Array.from(byId.values());
  const remoteOnly = merged.filter(
    a => state.remotePostsMap[a.id] && !baseArticles.some(b => b.id === a.id)
  );
  const others = merged.filter(a => !remoteOnly.includes(a));
  return [
    ...remoteOnly.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0)),
    ...others
  ];
}

export function mergeLocalAndRemote() {
  const customArticles = readJSON(STORAGE_KEYS.customArticles, []);
  const customPhotos = readJSON(STORAGE_KEYS.customPhotos, []);
  state.articles = mergePostsWithBase([...customArticles, ...(state.remoteArticles || [])]);
  state.photos = [...customPhotos, ...(state.remotePhotos || [])];
}

export async function loadData(forceFetch = false) {
  if (!forceFetch && state.remoteArticles && state.remotePhotos) {
    mergeLocalAndRemote();
    return;
  }

  const [articlesRes, photosRes] = await Promise.allSettled([
    fetch("./articles.json", { cache: "no-cache" }).then(r => {
      if (!r.ok) throw new Error(`articles.json HTTP ${r.status}`);
      return r.json();
    }),
    fetch("./photos.json", { cache: "no-cache" }).then(r => {
      if (!r.ok) throw new Error(`photos.json HTTP ${r.status}`);
      return r.json();
    })
  ]);

  state.remoteArticles =
    articlesRes.status === "fulfilled" && Array.isArray(articlesRes.value)
      ? articlesRes.value
      : [];

  state.remotePhotos =
    photosRes.status === "fulfilled" && Array.isArray(photosRes.value)
      ? photosRes.value
      : [];

  if (articlesRes.status === "rejected") {
    console.warn("Lỗi tải articles.json:", articlesRes.reason);
  }
  if (photosRes.status === "rejected") {
    console.warn("Lỗi tải photos.json:", photosRes.reason);
  }

  mergeLocalAndRemote();
}
