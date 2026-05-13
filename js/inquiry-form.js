import { pirinStore } from "./store-keys.js";

const STORE_MODULE = "https://esm.sh/@supabase/supabase-js@2.49.4";

function intakeForm() {
  return document.getElementById("intake");
}

function intakeFeedback() {
  return document.getElementById("intake-feedback");
}

function intakePreview() {
  return document.getElementById("intake-preview");
}

function intakeAlert() {
  return document.getElementById("intake-alert");
}

function intakeAlertTitle() {
  return document.getElementById("intake-alert-title");
}

function intakeAlertBody() {
  return document.getElementById("intake-alert-body");
}

function intakeAlertKicker() {
  return document.getElementById("intake-alert-kicker");
}

function intakeAlertClose() {
  return document.getElementById("intake-alert-close");
}

function readCheckedValues(form, name) {
  return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((node) => node.value);
}

function readValue(form, name) {
  const field = form.elements.namedItem(name);
  if (!field) {
    return "";
  }
  if (field instanceof RadioNodeList) {
    return field.value;
  }
  return field.value.trim();
}

function buildIntakeMessage(form) {
  const needs = readCheckedValues(form, "need");
  const lines = [
    "[피린디자인 상담 접수]",
    `이름: ${readValue(form, "name")}`,
    `연락처: ${readValue(form, "contact")}`,
    `하시는 일: ${readValue(form, "work")}`,
    `필요한 작업: ${needs.length ? needs.join(", ") : "미선택"}`,
    `페이지 수: ${readValue(form, "pages")}`,
    `오픈 시기: ${readValue(form, "timing")}`,
    `참고 주소: ${readValue(form, "reference") || "없음"}`,
    `남기고 싶은 말: ${readValue(form, "message") || "없음"}`,
  ];
  return lines.join("\n");
}

function buildIntakePayload(form) {
  return {
    name: readValue(form, "name"),
    contact: readValue(form, "contact"),
    work: readValue(form, "work"),
    needs: readCheckedValues(form, "need"),
    pages: readValue(form, "pages"),
    timing: readValue(form, "timing"),
    reference_url: readValue(form, "reference") || null,
    message: readValue(form, "message") || null,
    consent: true,
  };
}

function setFeedback(message, isSuccess = false) {
  const node = intakeFeedback();
  if (node) {
    node.textContent = message;
    node.classList.toggle("is-success", Boolean(message && isSuccess));
  }
}

function intakeFailMessage(code) {
  if (code === "PGRST205") {
    return "접수 저장 공간이 아직 연결되지 않았습니다. 잠시 후 다시 시도하거나 카카오채널·전화로 연락해 주세요.";
  }
  if (code === "SKIPPED") {
    return "접수를 저장하지 못했습니다. 잠시 후 다시 시도하거나 카카오채널·전화로 연락해 주세요.";
  }
  return "접수 저장에 실패했습니다. 잠시 후 다시 시도하거나 카카오채널·전화로 연락해 주세요.";
}

function showIntakeAlert({ title, body, kicker = "접수", tone = "ok" }) {
  const alert = intakeAlert();
  const titleNode = intakeAlertTitle();
  const bodyNode = intakeAlertBody();
  const kickerNode = intakeAlertKicker();
  if (!alert || !titleNode || !bodyNode || !kickerNode) {
    return;
  }

  kickerNode.textContent = kicker;
  titleNode.textContent = title;
  bodyNode.textContent = body;
  alert.classList.toggle("is-warn", tone === "warn");
  alert.removeAttribute("hidden");
  document.body.style.overflow = "hidden";
  intakeAlertClose()?.focus();
}

function hideIntakeAlert() {
  const alert = intakeAlert();
  if (!alert) {
    return;
  }
  alert.setAttribute("hidden", "");
  alert.classList.remove("is-warn");
  document.body.style.overflow = "";
}

async function pingDoneNotice() {
  if (!("Notification" in window) || Notification.permission === "denied") {
    return;
  }

  if (Notification.permission === "default") {
    const result = await Notification.requestPermission();
    if (result !== "granted") {
      return;
    }
  }

  new Notification("피린디자인 접수 완료", {
    body: "상담 접수가 정상적으로 들어왔습니다.",
  });
}

function showIntakeDone() {
  const message = "접수가 완료되었습니다. 내용을 확인한 뒤 빠르게 답변드리겠습니다.";
  setFeedback(message, true);
  showIntakeAlert({
    title: "접수가 완료되었습니다",
    body: "작성하신 내용을 받았습니다. 확인 후 연락드리겠습니다.",
    tone: "ok",
  });
  pingDoneNotice();
}

function showIntakeFail(code) {
  const message = intakeFailMessage(code);
  setFeedback(message);
  showIntakeAlert({
    title: "접수를 마치지 못했습니다",
    body: message,
    tone: "warn",
  });
}

function updatePreview(form) {
  const preview = intakePreview();
  if (!preview) {
    return;
  }

  const name = readValue(form, "name");
  const work = readValue(form, "work");
  const needs = readCheckedValues(form, "need");
  const pages = readValue(form, "pages");
  const timing = readValue(form, "timing");

  const title = preview.querySelector(".inquiry-preview-title");
  const body = preview.querySelector(".inquiry-preview-body");

  if (!name && !work) {
    if (title) {
      title.textContent = "아직 적은 내용이 없습니다";
    }
    if (body) {
      body.textContent = "이름과 연락처를 적으면 여기에 짧게 정리됩니다.";
    }
    return;
  }

  if (title) {
    title.textContent = name ? `${name} 님 접수 초안` : "접수 초안";
  }

  const parts = [];
  if (work) {
    parts.push(work);
  }
  if (needs.length) {
    parts.push(needs.join(", "));
  }
  if (pages) {
    parts.push(pages);
  }
  if (timing) {
    parts.push(timing);
  }

  if (body) {
    body.textContent = parts.length ? parts.join(" / ") : "필요한 작업과 일정을 골라 주세요.";
  }
}

function markInvalid(form) {
  let firstInvalid = null;
  const fields = form.querySelectorAll("input, textarea, select");

  fields.forEach((field) => {
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) {
      return;
    }

    if (field.type === "checkbox" && field.name === "need") {
      field.closest(".intake-field")?.classList.remove("is-invalid");
      return;
    }

    if (!field.checkValidity()) {
      field.classList.add("is-invalid");
      if (!firstInvalid) {
        firstInvalid = field;
      }
    } else {
      field.classList.remove("is-invalid");
    }
  });

  const needs = readCheckedValues(form, "need");
  const needField = form.querySelector(".intake-field:has(input[name='need'])");
  if (needField && needs.length === 0) {
    needField.classList.add("is-invalid");
    if (!firstInvalid) {
      firstInvalid = form.querySelector("input[name='need']");
    }
  } else if (needField) {
    needField.classList.remove("is-invalid");
  }

  return firstInvalid;
}

function validateIntake(form) {
  const needs = readCheckedValues(form, "need");
  const valid = form.checkValidity() && needs.length > 0;
  const firstInvalid = markInvalid(form);

  if (!valid) {
    setFeedback("비어 있는 칸을 먼저 채워 주세요.");
    firstInvalid?.focus();
    return false;
  }

  setFeedback("");
  return true;
}

async function copyIntakeMessage(message) {
  if (!navigator.clipboard?.writeText) {
    return false;
  }

  try {
    await navigator.clipboard.writeText(message);
    return true;
  } catch (error) {
    return false;
  }
}

function promptKakaoChannel() {
  const channelLink = document.querySelector(".inquiry-side a[data-kakao-channel]") ?? document.querySelector("a[data-kakao-channel]");
  if (!(channelLink instanceof HTMLAnchorElement)) {
    return;
  }

  channelLink.focus();
  channelLink.classList.add("is-prompt");
}

function storeReady() {
  return Boolean(pirinStore.enabled && pirinStore.url && pirinStore.anonKey);
}

async function tuckIntake(form) {
  if (!storeReady()) {
    return { ok: false, skipped: true };
  }

  const { createClient } = await import(STORE_MODULE);
  const client = createClient(pirinStore.url, pirinStore.anonKey);
  const { error } = await client.from("inquiries").insert(buildIntakePayload(form));

  if (error) {
    return { ok: false, code: error.code ?? "UNKNOWN" };
  }

  return { ok: true };
}

async function persistIntake(form) {
  const result = await tuckIntake(form);
  if (result.skipped) {
    return { ok: false, code: "SKIPPED" };
  }
  if (!result.ok) {
    return { ok: false, code: result.code ?? "UNKNOWN" };
  }
  return { ok: true };
}

function bindIntakeForm() {
  const form = intakeForm();
  if (!form) {
    return;
  }

  const sync = () => updatePreview(form);
  form.addEventListener("input", sync);
  form.addEventListener("change", sync);
  sync();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateIntake(form)) {
      return;
    }

    if (!storeReady()) {
      showIntakeFail("SKIPPED");
      return;
    }

    const saved = await persistIntake(form);
    if (!saved.ok) {
      showIntakeFail(saved.code);
      return;
    }

    showIntakeDone();
    form.reset();
    updatePreview(form);
  });

  const kakaoButton = form.querySelector(".intake-kakao");
  kakaoButton?.addEventListener("click", async () => {
    if (!validateIntake(form)) {
      return;
    }

    if (storeReady()) {
      const saved = await persistIntake(form);
      if (!saved.ok) {
        showIntakeFail(saved.code);
        return;
      }
    }

    const message = buildIntakeMessage(form);
    const copied = await copyIntakeMessage(message);
    const intro = storeReady() ? "접수가 완료되었습니다." : "작성하신 내용을 준비했습니다.";

    if (copied) {
      setFeedback(`${intro} 자동으로 복사해 두었습니다. 오른쪽 카카오채널 상담 버튼을 누른 뒤 채팅창에 붙여 넣어 주세요.`, true);
    } else {
      setFeedback(`${intro} 자동 복사가 되지 않았으면 채팅창에 접수 내용을 직접 적어 주세요.`, true);
    }

    if (storeReady()) {
      showIntakeAlert({
        title: "접수가 완료되었습니다",
        body: "내용을 복사해 두었습니다. 카카오채널 채팅에 붙여 넣어 주세요.",
        tone: "ok",
      });
      pingDoneNotice();
    }

    promptKakaoChannel();
  });

  intakeAlertClose()?.addEventListener("click", hideIntakeAlert);
  intakeAlert()?.addEventListener("click", (event) => {
    if (event.target === intakeAlert()) {
      hideIntakeAlert();
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !intakeAlert()?.hasAttribute("hidden")) {
      hideIntakeAlert();
    }
  });
}

bindIntakeForm();
