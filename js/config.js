// Đổi thành false sau Tết để tắt toàn bộ hiệu ứng Tết Đinh Mùi 2027
export const TET_MODE = true;

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDMo176fCO4dLiWR0W-YhRWMvMEu1xc50c",
  authDomain: "bang-tin-9c1.firebaseapp.com",
  projectId: "bang-tin-9c1",
  storageBucket: "bang-tin-9c1.firebasestorage.app",
  messagingSenderId: "501161400057",
  appId: "1:501161400057:web:e2415028eeeadc23623428"
};

export const CATEGORIES = {
  "tin-lop":    { label: "Tin Lớp",    icon: "🏠", className: "cat-tin-lop" },
  "tin-truong": { label: "Tin Trường", icon: "🏫", className: "cat-tin-truong" },
  "hoc-tap":    { label: "Học Tập",    icon: "📚", className: "cat-hoc-tap" },
  "giai-tri":   { label: "Giải Trí",   icon: "🎧", className: "cat-giai-tri" }
};

export const GALLERY_ALBUMS = {
  "ky-yeu":     { label: "Kỷ yếu",               icon: "🎓" },
  "hoat-dong":  { label: "Hoạt động lớp",        icon: "✨" },
  "van-nghe":   { label: "Văn nghệ & Thể thao",  icon: "🏆" },
  "hau-truong": { label: "Hậu trường vui",       icon: "🤣" },
  "thanh-vien": { label: "Thành viên trong lớp", icon: "👨‍🎓" }
};

export const GALLERY_PAGE_SIZE = 12;

export const UPCOMING_EVENTS = [
  { day: "12", month: "Thg 1", year: "2027", title: "Thi HSG lớp 9", note: "Chúc các bạn thi tốt! ✨" },
  { day: "00", month: "Thg 0", title: "TBA", note: "TBA" },
  { day: "00", month: "Thg 0", title: "TBA", note: "TBA" }
];

export const STORAGE_KEYS = {
  theme: "c1_theme",
  likes: "c1_likes",
  comments: "c1_comments",
  customArticles: "c1_custom_articles",
  customPhotos: "c1_custom_photos"
};

export const CATEGORY_GRADIENTS = {
  "tin-lop": "linear-gradient(135deg, #059669 0%, #0ea5e9 100%)",
  "tin-truong": "linear-gradient(135deg, #1d4ed8 0%, #4f46e5 100%)",
  "hoc-tap": "linear-gradient(135deg, #6d28d9 0%, #2563eb 100%)",
  "giai-tri": "linear-gradient(135deg, #e11d48 0%, #f97316 100%)"
};

export const ALBUM_GRADIENTS = {
  "ky-yeu": "linear-gradient(135deg, #0f766e 0%, #2563eb 60%, #4f46e5 100%)",
  "hoat-dong": "linear-gradient(135deg, #059669 0%, #0ea5e9 100%)",
  "van-nghe": "linear-gradient(135deg, #7c3aed 0%, #e11d48 100%)",
  "hau-truong": "linear-gradient(135deg, #e11d48 0%, #f97316 100%)"
};
