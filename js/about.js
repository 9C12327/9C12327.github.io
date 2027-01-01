import { escapeHTML, getInitials, isSafeUrl } from "./utils.js";

let classInfoData = null;
let studentGroupFilter = "all";
let studentSearchQuery = "";

function renderAvatarHTML(name, url) {
  const initials = escapeHTML(getInitials(name || "C1"));
  if (url && isSafeUrl(url)) {
    return `<div class="member-avatar">${initials}<img src="${escapeHTML(url)}" alt="${escapeHTML(name)}" loading="lazy" decoding="async" onerror="this.remove()" /></div>`;
  }
  return `<div class="member-avatar">${initials}</div>`;
}

async function loadClassInfo() {
  if (classInfoData) return classInfoData;
  try {
    const res = await fetch("./class.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    classInfoData = await res.json();
  } catch (err) {
    console.warn("Không tải được class.json:", err);
    classInfoData = {
      school: "",
      className: "Lớp C1",
      cohort: "2023–2027",
      intro: "",
      homeroomTeacher: null,
      leaders: [],
      students: []
    };
  }
  return classInfoData;
}

function renderStudentCardsOnly() {
  const grid = document.getElementById("students-grid");
  const countEl = document.getElementById("student-result-count");
  if (!grid || !classInfoData) return;

  const q = studentSearchQuery.trim().toLowerCase();
  const filtered = (classInfoData.students || []).filter(s => {
    const matchGroup =
      studentGroupFilter === "all" || String(s.group) === String(studentGroupFilter);
    return matchGroup && (!q || String(s.name || "").toLowerCase().includes(q));
  });

  if (countEl) countEl.textContent = `${filtered.length} học sinh`;
  grid.innerHTML = filtered.length
    ? filtered
        .map(
          s => `
        <div class="member-card">
          ${renderAvatarHTML(s.name, s.avatar)}
          <div>
            <strong>${escapeHTML(s.name)}</strong>
            <span>Tổ ${escapeHTML(s.group || "?")}</span>
          </div>
        </div>`
        )
        .join("")
    : `<div class="empty-state">Không tìm thấy học sinh phù hợp.</div>`;
}

export async function renderAboutView() {
  const data = await loadClassInfo();
  const groups = [...new Set((data.students || []).map(s => s.group).filter(Boolean))].sort(
    (a, b) => a - b
  );

  document.getElementById("about-root").innerHTML = `
    <div class="about-banner">
      <div style="font-size:0.84rem; opacity:0.9;">🏫 ${escapeHTML(data.school || "")}${
        data.cohort ? ` • ${escapeHTML(data.cohort)}` : ""
      }</div>
      <h1>${escapeHTML(data.className || "Lớp C1")}</h1>
      <p>${escapeHTML(data.intro || "")}</p>
    </div>

    ${
      data.homeroomTeacher
        ? `
      <div class="about-block">
        <div class="section-head"><h2 class="section-title">Giáo viên chủ nhiệm</h2></div>
        <div class="teacher-card">
          ${renderAvatarHTML(data.homeroomTeacher.name, data.homeroomTeacher.avatar)}
          <div>
            <strong style="font-size:1.05rem;">${escapeHTML(data.homeroomTeacher.name)}</strong>
            <div style="font-size:0.84rem; color:var(--text-muted);">${escapeHTML(
              data.homeroomTeacher.subject || "Giáo viên chủ nhiệm"
            )}</div>
          </div>
        </div>
      </div>`
        : ""
    }

    ${
      (data.leaders || []).length
        ? `
      <div class="about-block">
        <div class="section-head"><h2 class="section-title">Ban cán sự lớp</h2></div>
        <div class="leaders-grid">
          ${data.leaders
            .map(
              l => `
            <div class="member-card">
              ${renderAvatarHTML(l.name, l.avatar)}
              <div>
                <strong>${escapeHTML(l.name)}</strong>
                <span>${escapeHTML(l.role || "")}</span>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>`
        : ""
    }

    <div class="about-block">
      <div class="section-head">
        <h2 class="section-title">Danh sách học sinh</h2>
        <span style="font-size:0.84rem; color:var(--text-muted);" id="student-result-count"></span>
      </div>
      <div class="toolbar">
        <div class="filter-pills" id="student-group-pills">
          <button class="pill ${studentGroupFilter === "all" ? "active" : ""}" data-group="all">Tất cả</button>
          ${groups
            .map(
              g =>
                `<button class="pill ${
                  String(studentGroupFilter) === String(g) ? "active" : ""
                }" data-group="${escapeHTML(g)}">Tổ ${escapeHTML(g)}</button>`
            )
            .join("")}
        </div>
        <div class="search-box">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input type="search" id="student-search-input" value="${escapeHTML(
            studentSearchQuery
          )}" placeholder="Tìm tên học sinh..." />
        </div>
      </div>
      <div class="students-grid" id="students-grid"></div>
    </div>
  `;

  document.querySelectorAll("#student-group-pills [data-group]").forEach(btn => {
    btn.addEventListener("click", () => {
      studentGroupFilter = btn.dataset.group;
      document
        .querySelectorAll("#student-group-pills [data-group]")
        .forEach(b => b.classList.toggle("active", b === btn));
      renderStudentCardsOnly();
    });
  });

  document.getElementById("student-search-input")?.addEventListener("input", e => {
    studentSearchQuery = e.target.value;
    renderStudentCardsOnly();
  });

  renderStudentCardsOnly();
}
