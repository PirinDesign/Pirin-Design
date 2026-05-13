import { pirinStore } from "./store-keys.js";

const STORE_MODULE = "https://esm.sh/@supabase/supabase-js@2.49.4";

const gateSection = document.getElementById("binder-gate");
const boardSection = document.getElementById("binder-board");
const signinForm = document.getElementById("binder-signin");
const noteNode = document.getElementById("binder-note");
const signNode = document.getElementById("binder-sign");
const blankNode = document.getElementById("binder-blank");
const stackNode = document.getElementById("binder-stack");
const reloadButton = document.getElementById("binder-reload");
const outButton = document.getElementById("binder-out");

let client = null;
const slabCache = new Map();

function storeReady() {
  return Boolean(pirinStore.enabled && pirinStore.url && pirinStore.anonKey);
}

function readerMails() {
  return (pirinStore.binderReaders ?? []).map((mail) => mail.toLowerCase());
}

function hasReaderAccess(mail) {
  const normalized = (mail || "").trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  const readers = readerMails();
  return readers.length === 0 || readers.includes(normalized);
}

function setNote(message, isError = false) {
  if (!noteNode) {
    return;
  }
  noteNode.textContent = message;
  noteNode.classList.toggle("is-error", Boolean(message && isError));
}

function showGate() {
  gateSection?.removeAttribute("hidden");
  boardSection?.setAttribute("hidden", "");
  if (signNode) {
    signNode.textContent = "";
  }
  blankNode?.setAttribute("hidden", "");
  stackNode?.setAttribute("hidden", "");
  if (stackNode) {
    stackNode.innerHTML = "";
  }
  slabCache.clear();
}

function showBoard(mail) {
  gateSection?.setAttribute("hidden", "");
  boardSection?.removeAttribute("hidden");
  if (signNode) {
    signNode.textContent = mail ? `${mail}로 들어옴` : "";
  }
}

async function openHold() {
  if (!storeReady()) {
    return null;
  }
  if (!client) {
    const { createClient } = await import(STORE_MODULE);
    client = createClient(pirinStore.url, pirinStore.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return client;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function parseInstant(value) {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const raw = String(value).trim();
  if (!raw) {
    return null;
  }

  if (/[zZ]$|[+-]\d{2}(:\d{2})?$/.test(raw)) {
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const normalized = raw.includes("T") ? raw : raw.replace(" ", "T");
  const date = new Date(`${normalized}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = parseInstant(value);
  if (!date) {
    return "-";
  }

  const parts = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Seoul",
  }).formatToParts(date);

  const pick = (type) => parts.find((part) => part.type === type)?.value ?? "";
  return `${pick("year")}. ${pick("month")}. ${pick("day")}. ${pick("dayPeriod")} ${pick("hour")}:${pick("minute")}`;
}

function formatNeeds(needs) {
  if (!Array.isArray(needs) || needs.length === 0) {
    return "미선택";
  }
  return needs.join(", ");
}

function contactHref(contact) {
  const value = String(contact || "").trim();
  if (!value) {
    return null;
  }
  if (value.includes("@")) {
    return `mailto:${encodeURIComponent(value)}`;
  }
  const digits = value.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
}

function buildSlabCopy(slab) {
  const lines = [
    "[피린디자인 상담 접수]",
    `접수일: ${formatDate(slab.created_at)}`,
    `이름: ${slab.name}`,
    `연락처: ${slab.contact}`,
    `하시는 일: ${slab.work}`,
    `필요한 작업: ${formatNeeds(slab.needs)}`,
    `페이지 수: ${slab.pages || "-"}`,
    `오픈 시기: ${slab.timing}`,
    `참고 주소: ${slab.reference_url || "없음"}`,
    `남기고 싶은 말: ${slab.message || "없음"}`,
  ];
  return lines.join("\n");
}

function paintSlabs(slabs) {
  if (!stackNode || !blankNode) {
    return;
  }

  if (!slabs.length) {
    stackNode.innerHTML = "";
    stackNode.setAttribute("hidden", "");
    blankNode.removeAttribute("hidden");
    slabCache.clear();
    return;
  }

  blankNode.setAttribute("hidden", "");
  stackNode.removeAttribute("hidden");
  slabCache.clear();
  stackNode.innerHTML = slabs
    .map((slab) => {
      slabCache.set(slab.id, slab);
      const href = contactHref(slab.contact);
      const contactMarkup = href
        ? `<a class="binder-slab-link" href="${escapeHtml(href)}">${escapeHtml(slab.contact)}</a>`
        : escapeHtml(slab.contact || "-");
      const referenceMarkup = slab.reference_url
        ? `<a class="binder-slab-link" href="${escapeHtml(slab.reference_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(slab.reference_url)}</a>`
        : "없음";
      const messageMarkup = slab.message ? escapeHtml(slab.message) : "없음";

      return `
        <article class="binder-slab">
          <header class="binder-slab-head">
            <div>
              <p class="binder-slab-kicker">${escapeHtml(formatDate(slab.created_at))}</p>
              <h2 class="binder-slab-title">${escapeHtml(slab.name)}</h2>
            </div>
            <button class="binder-act binder-act-quiet binder-act-copy" type="button" data-slab="${escapeHtml(slab.id)}">복사</button>
          </header>
          <dl class="binder-slab-grid">
            <div>
              <dt>연락처</dt>
              <dd>${contactMarkup}</dd>
            </div>
            <div>
              <dt>하시는 일</dt>
              <dd>${escapeHtml(slab.work)}</dd>
            </div>
            <div>
              <dt>필요한 작업</dt>
              <dd>${escapeHtml(formatNeeds(slab.needs))}</dd>
            </div>
            <div>
              <dt>페이지 수</dt>
              <dd>${escapeHtml(slab.pages || "-")}</dd>
            </div>
            <div>
              <dt>오픈 시기</dt>
              <dd>${escapeHtml(slab.timing)}</dd>
            </div>
            <div class="binder-slab-wide">
              <dt>참고 주소</dt>
              <dd>${referenceMarkup}</dd>
            </div>
            <div class="binder-slab-wide">
              <dt>남기고 싶은 말</dt>
              <dd class="binder-slab-body">${messageMarkup}</dd>
            </div>
          </dl>
        </article>
      `;
    })
    .join("");
}

async function pullSlabs() {
  const hold = await openHold();
  if (!hold) {
    setNote("저장 연결 정보가 없습니다. 잠시 후 다시 시도해 주세요.", true);
    return;
  }

  setNote("접수 목록을 불러오는 중입니다.");

  const { data, error } = await hold
    .from("inquiries")
    .select("id, created_at, name, contact, work, needs, pages, timing, reference_url, message")
    .order("created_at", { ascending: false });

  if (error) {
    setNote("목록을 불러오지 못했습니다. 계정 권한을 확인해 주세요.", true);
    return;
  }

  paintSlabs(data ?? []);
  setNote(`총 ${data?.length ?? 0}건의 접수를 불러왔습니다.`);
}

async function syncGate() {
  const hold = await openHold();
  if (!hold) {
    setNote("저장 연결 정보가 없습니다. 잠시 후 다시 시도해 주세요.", true);
    showGate();
    return;
  }

  const { data, error } = await hold.auth.getSession();
  if (error) {
    setNote("로그인 상태를 확인하지 못했습니다.", true);
    showGate();
    return;
  }

  const mail = data.session?.user?.email ?? "";
  if (!data.session || !hasReaderAccess(mail)) {
    if (data.session) {
      await hold.auth.signOut();
      setNote("권한이 없는 계정입니다.", true);
    }
    showGate();
    return;
  }

  showBoard(mail);
  await pullSlabs();
}

async function enterGate(mail, pass) {
  const hold = await openHold();
  if (!hold) {
    setNote("저장 연결 정보가 없습니다.", true);
    return;
  }

  if (!hasReaderAccess(mail)) {
    setNote("등록된 메일만 들어올 수 있습니다.", true);
    return;
  }

  setNote("로그인하는 중입니다.");

  const { data, error } = await hold.auth.signInWithPassword({ email: mail, password: pass });
  if (error) {
    setNote("이메일 또는 비밀번호를 다시 확인해 주세요.", true);
    return;
  }

  const sessionMail = data.user?.email ?? mail;
  if (!hasReaderAccess(sessionMail)) {
    await hold.auth.signOut();
    setNote("권한이 없는 계정입니다.", true);
    showGate();
    return;
  }

  showBoard(sessionMail);
  await pullSlabs();
}

async function leaveGate() {
  const hold = await openHold();
  if (hold) {
    await hold.auth.signOut();
  }
  showGate();
  setNote("로그아웃했습니다.");
}

async function copyText(text) {
  if (!navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    return false;
  }
}

signinForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const mail = signinForm.elements.namedItem("email");
  const pass = signinForm.elements.namedItem("password");
  if (!(mail instanceof HTMLInputElement) || !(pass instanceof HTMLInputElement)) {
    return;
  }
  await enterGate(mail.value.trim(), pass.value);
});

reloadButton?.addEventListener("click", () => {
  pullSlabs();
});

outButton?.addEventListener("click", () => {
  leaveGate();
});

stackNode?.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }
  const button = target.closest("[data-slab]");
  if (!(button instanceof HTMLButtonElement)) {
    return;
  }
  const slab = slabCache.get(button.dataset.slab ?? "");
  if (!slab) {
    setNote("복사할 접수를 찾지 못했습니다.", true);
    return;
  }
  const copied = await copyText(buildSlabCopy(slab));
  setNote(copied ? "접수 내용을 복사했습니다." : "복사에 실패했습니다. 브라우저 권한을 확인해 주세요.", !copied);
});

syncGate();
