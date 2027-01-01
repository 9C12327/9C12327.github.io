import { TET_MODE } from "./config.js";

function initTetDecor() {
  if (!TET_MODE) return;

  const TET_TARGET = new Date("2027-02-06T00:00:00+07:00").getTime();
  const PETAL_PREF_KEY = "c1_tet_petals_off";
  const FORTUNES = [
    { tag: "Đại Cát • Học Tập", text: "Năm Đinh Mùi học đâu nhớ đó, kiểm tra trúng tủ, điểm 10 đều tay!" },
    { tag: "Thượng Cát • Kiểm Tra", text: "Gặp câu khó là chợt nhớ ngay công thức, bài làm trơn tru từ đầu đến cuối." },
    { tag: "Cát Tường • Lớp C1", text: "Tập thể C1 (23–27) năm nay đoàn kết hết nấc, hoạt động nào cũng rinh giải lớn!" },
    { tag: "Hạnh Phúc • Tình Bạn", text: "Cả năm cười thả ga bên hội bạn thân, kỷ yếu chụp kiểu nào cũng xuất sắc." },
    { tag: "An Khang • Sức Khỏe", text: "Ngủ ngon đủ giấc, tinh thần sảng khoái, không bao giờ gục gã trước deadline." },
    { tag: "Đại Cát • Tài Lộc", text: "Bao lì xì năm nay dày bất ngờ, tiền tiêu vặt rủng rỉnh cả học kỳ!" },
    { tag: "Vui Vẻ • Giờ Học", text: "Thoát kiếp bị gọi đúng lúc chưa thuộc bài, giơ tay phát biểu là được cộng điểm." },
    { tag: "Thượng Cát • Kỷ Yếu", text: "Ngày chụp kỷ yếu nắng đẹp dịu dàng, ảnh nào đăng lên cũng nghìn tim." },
    { tag: "Tấn Tài • Gia Đình", text: "Gia đình luôn mạnh khỏe, bình an, vạn sự hanh thông trong năm mới Đinh Mùi." },
    { tag: "Như Ý • Mục Tiêu", text: "Mọi mục tiêu năm 2027 của bạn đều về đích đúng hẹn, thậm chí còn vượt kỳ vọng!" },
    { tag: "Cát Lành • Tinh Thần", text: "Bớt lo âu, thêm tự tin — phiên bản rực rỡ nhất của bạn đang chờ phía trước." },
    { tag: "Siêu Cát • Tình Duyên", text: "Người thương năm nay chủ động bắt chuyện, đi học mỗi sáng đều thấy vui!" },
    { tag: "Bình An • Đời Sống", text: "Ăn ngon mặc đẹp, đi học không kẹt xe, quên áo mưa thì trời tạnh ráo." },
    { tag: "Đại Cát • May Mắn", text: "Trắc nghiệm lụi phát nào trúng phát đó — nhưng nhớ ôn kỹ cho chắc nhé!" },
    { tag: "Hưng Vượng • Sáng Tạo", text: "Ý tưởng tuôn trào không dứt, thuyết trình một phát là cả lớp vỗ tay rần rần." },
    { tag: "Thượng Cát • Ước Mơ", text: "Chúc bạn đỗ đúng nguyện vọng mơ ước và tự hào về nỗ lực của chính mình!" },
    { tag: "Cát Tường • Thầy Cô", text: "Luôn được thầy cô yêu mến, bạn bè tin tưởng và hỗ trợ hết mình." },
    { tag: "Vạn Sự Như Ý", text: "Chúc mừng năm mới Đinh Mùi 2027 — Sức khỏe dồi dào, niềm vui đong đầy!" }
  ];

  let petalsOff = false;
  try {
    petalsOff = localStorage.getItem(PETAL_PREF_KEY) === "1";
  } catch {}

  document.documentElement.setAttribute("data-tet", "on");

  const lanternSVG = `
    <svg viewBox="0 0 48 92" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <line x1="24" y1="0" x2="24" y2="14" stroke="#FDE047" stroke-width="2"/>
      <rect x="15" y="13" width="18" height="5" rx="2" fill="#F59E0B"/>
      <ellipse cx="24" cy="39" rx="19" ry="22" fill="#DC2626"/>
      <ellipse cx="24" cy="39" rx="12" ry="21.5" stroke="#FDE047" stroke-width="1.2" stroke-opacity="0.65"/>
      <ellipse cx="24" cy="39" rx="5" ry="21.5" stroke="#FDE047" stroke-width="1" stroke-opacity="0.5"/>
      <rect x="15" y="59" width="18" height="5" rx="2" fill="#F59E0B"/>
      <line x1="24" y1="64" x2="24" y2="88" stroke="#F59E0B" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="20" y1="64" x2="18" y2="82" stroke="#FDE047" stroke-width="1.4" stroke-linecap="round"/>
      <line x1="28" y1="64" x2="30" y2="82" stroke="#FDE047" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`;
  ["left", "right"].forEach(side => {
    const l = document.createElement("div");
    l.className = `tet-lantern ${side}`;
    l.innerHTML = lanternSVG;
    document.body.appendChild(l);
  });

  const petalLayer = document.createElement("div");
  petalLayer.id = "tet-petals";
  const symbols = ["🌸", "🌼", "🌸", "✨"];
  for (let i = 0; i < 12; i++) {
    const p = document.createElement("span");
    p.className = "tet-petal";
    p.textContent = symbols[i % symbols.length];
    p.style.left = `${(i * 8.5 + (i % 3) * 2.5).toFixed(1)}vw`;
    p.style.fontSize = `${13 + (i % 4) * 3}px`;
    p.style.animationDuration = `${11 + (i % 5) * 2.6}s`;
    p.style.animationDelay = `${-(i * 1.9).toFixed(1)}s`;
    p.style.setProperty("--tet-drift", `${(i % 2 === 0 ? 1 : -1) * (28 + (i % 4) * 14)}px`);
    petalLayer.appendChild(p);
  }
  document.body.appendChild(petalLayer);

  const homeContainer = document.querySelector("#home-view .container");
  let countdownEl = null;
  if (homeContainer) {
    const banner = document.createElement("div");
    banner.className = "tet-banner";
    banner.innerHTML = `
      <div class="tet-banner-left">
        <div class="tet-banner-title">🧧 Chào Xuân Đinh Mùi 2027 • C1 (23–27)</div>
        <div class="tet-banner-sub" id="tet-banner-sub">Đếm ngược tới Mùng 1 Tết (Thứ Bảy, 06/02/2027)</div>
      </div>
      <div class="tet-countdown" id="tet-countdown"></div>
      <button type="button" class="tet-lixi-cta" id="tet-banner-lixi">🎁 Rút quẻ lì xì</button>
    `;
    homeContainer.insertBefore(banner, homeContainer.firstChild);
    countdownEl = document.getElementById("tet-countdown");
  }

  function updateCountdown() {
    if (!countdownEl) return;
    const diff = TET_TARGET - Date.now();
    if (diff <= 0) {
      countdownEl.innerHTML = `<strong style="color:#fef08a; font-size:1rem;">🎉 Chúc Mừng Năm Mới 2027!</strong>`;
      const sub = document.getElementById("tet-banner-sub");
      if (sub) sub.textContent = "Chúc tập thể C1 một năm Đinh Mùi Vạn Sự Như Ý ✨";
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    const pad = n => String(n).padStart(2, "0");
    countdownEl.innerHTML = `
      <div class="tet-time-box"><strong>${d}</strong><span>Ngày</span></div>
      <div class="tet-time-box"><strong>${pad(h)}</strong><span>Giờ</span></div>
      <div class="tet-time-box"><strong>${pad(m)}</strong><span>Phút</span></div>
      <div class="tet-time-box"><strong>${pad(s)}</strong><span>Giây</span></div>
    `;
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  const fortuneModal = document.createElement("div");
  fortuneModal.className = "modal-backdrop";
  fortuneModal.id = "tet-fortune-modal";
  fortuneModal.setAttribute("aria-hidden", "true");
  fortuneModal.innerHTML = `
    <div class="modal-card tet-fortune-card">
      <div style="display:flex; justify-content:flex-end;">
        <button type="button" class="icon-btn" id="tet-fortune-close" aria-label="Đóng" style="background:rgba(255,255,255,0.16); color:#fff; border-color:rgba(253,224,71,0.4);">✕</button>
      </div>
      <div class="tet-envelope-icon">🧧</div>
      <div><span class="tet-fortune-badge" id="tet-fortune-tag">Lộc Đầu Xuân</span></div>
      <p class="tet-fortune-text" id="tet-fortune-text"></p>
      <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
        <button type="button" class="tet-lixi-cta" id="tet-fortune-reroll">🎲 Bốc quẻ khác</button>
      </div>
    </div>
  `;
  document.body.appendChild(fortuneModal);

  let lastIdx = -1;
  function drawFortune() {
    let idx = Math.floor(Math.random() * FORTUNES.length);
    if (FORTUNES.length > 1 && idx === lastIdx) idx = (idx + 1) % FORTUNES.length;
    lastIdx = idx;
    const f = FORTUNES[idx];
    document.getElementById("tet-fortune-tag").textContent = f.tag;
    document.getElementById("tet-fortune-text").textContent = `“${f.text}”`;
    fortuneModal.classList.add("open");
    fortuneModal.setAttribute("aria-hidden", "false");
  }

  document.getElementById("tet-fortune-close").addEventListener("click", () => {
    fortuneModal.classList.remove("open");
    fortuneModal.setAttribute("aria-hidden", "true");
  });
  fortuneModal.addEventListener("click", e => {
    if (e.target === fortuneModal) {
      fortuneModal.classList.remove("open");
      fortuneModal.setAttribute("aria-hidden", "true");
    }
  });
  document.getElementById("tet-fortune-reroll").addEventListener("click", drawFortune);
  document.getElementById("tet-banner-lixi")?.addEventListener("click", drawFortune);

  const dock = document.createElement("div");
  dock.className = "tet-dock";
  dock.innerHTML = `
    <button type="button" class="tet-dock-lixi" id="tet-dock-lixi">🧧 Lì xì</button>
    <button type="button" class="tet-dock-toggle" id="tet-dock-toggle"></button>
  `;
  document.body.appendChild(dock);

  function syncPetalState() {
    petalLayer.style.display = petalsOff ? "none" : "block";
    document.getElementById("tet-dock-toggle").textContent = petalsOff
      ? "🌸 Bật hoa"
      : "✕ Tắt hoa";
  }
  syncPetalState();

  document.getElementById("tet-dock-lixi").addEventListener("click", drawFortune);
  document.getElementById("tet-dock-toggle").addEventListener("click", () => {
    petalsOff = !petalsOff;
    try {
      localStorage.setItem(PETAL_PREF_KEY, petalsOff ? "1" : "0");
    } catch {}
    syncPetalState();
  });
}

initTetDecor();
