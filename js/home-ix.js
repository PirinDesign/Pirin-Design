const root = document.documentElement;
const indexButton = document.querySelector(".mast-index");
const siteIndex = document.getElementById("site-index");

const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduceMotion = motionQuery.matches;

const hand = { x: 0.5, y: 0.5, active: false };
let frame = 0;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function setHand(clientX, clientY) {
  const width = window.innerWidth || 1;
  const height = window.innerHeight || 1;
  hand.x = clamp(clientX / width, 0, 1);
  hand.y = clamp(clientY / height, 0, 1);
  hand.active = true;
}

function applyHand() {
  const x = hand.x;
  const y = hand.y;
  root.style.setProperty("--hand-x", x.toFixed(4));
  root.style.setProperty("--hand-y", y.toFixed(4));

  if (reduceMotion) {
    root.style.setProperty("--tilt-x", "0deg");
    root.style.setProperty("--tilt-y", "0deg");
    root.style.setProperty("--field-shift", "0px");
    root.style.setProperty("--rail-shift", "0px");
    return;
  }

  root.style.setProperty("--tilt-x", `${(x - 0.5) * 10}deg`);
  root.style.setProperty("--tilt-y", `${(y - 0.5) * -8}deg`);
  root.style.setProperty("--field-shift", `${(x - 0.5) * 48}px`);
  root.style.setProperty("--rail-shift", `${(y - 0.5) * 36}px`);
}

function applyScroll() {
  const scrollY = window.scrollY;
  const viewport = window.innerHeight || 1;
  const heroEnd = viewport * 1.1;
  const scrollProgress = clamp(scrollY / heroEnd, 0, 1);
  root.style.setProperty("--scroll", scrollProgress.toFixed(4));

  const driftSection = document.querySelector(".drift");
  if (driftSection) {
    const rect = driftSection.getBoundingClientRect();
    const total = driftSection.offsetHeight - viewport;
    const traveled = clamp(scrollY - (driftSection.offsetTop - viewport * 0.2), 0, total);
    const driftProgress = total > 0 ? traveled / total : 0;
    root.style.setProperty("--drift", driftProgress.toFixed(4));
  }

  const pulseSection = document.querySelector(".pulse");
  if (pulseSection) {
    const rect = pulseSection.getBoundingClientRect();
    const start = viewport * 0.35;
    const span = viewport * 0.9;
    const pulseProgress = clamp((start - rect.top) / span, 0, 1);
    root.style.setProperty("--pulse", pulseProgress.toFixed(4));
  }
}

function syncViewport() {
  const width = window.innerWidth || 1;
  const height = window.innerHeight || 1;
  const minSide = Math.min(width, height);
  const scale = clamp(width / 1280, 0.78, 1.14);

  root.style.setProperty("--vw", `${width}px`);
  root.style.setProperty("--vh", `${height}px`);
  root.style.setProperty("--viewport-min", `${minSide}px`);
  root.style.setProperty("--viewport-scale", scale.toFixed(4));
}

function tick() {
  applyHand();
  applyScroll();
  frame = 0;
}

function requestTick() {
  if (frame) {
    return;
  }
  frame = window.requestAnimationFrame(tick);
}

function isHomePath(pathname) {
  if (pathname === "/" || pathname === "") {
    return true;
  }
  return pathname.endsWith("/index.html") || pathname.endsWith("index.html");
}

function toggleIndex(force) {
  if (!indexButton || !siteIndex) {
    return;
  }
  const open = typeof force === "boolean" ? force : indexButton.getAttribute("aria-expanded") !== "true";
  indexButton.setAttribute("aria-expanded", String(open));
  siteIndex.hidden = !open;
  siteIndex.setAttribute("aria-hidden", String(!open));
  document.body.style.overflow = open ? "hidden" : "";
}

function handleIndexLink(event) {
  const link = event.target.closest("a");
  if (!link || !siteIndex.contains(link)) {
    return;
  }

  toggleIndex(false);

  const target = new URL(link.href, window.location.href);
  const samePage = target.origin === window.location.origin
    && target.pathname === window.location.pathname
    && target.search === window.location.search;
  const sameHome = isHomePath(target.pathname) && isHomePath(window.location.pathname);

  if (samePage || sameHome) {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }
}

const KAKAO_CHANNEL_URL = "http://pf.kakao.com/_xnxdDKX";

function bindContactLinks() {
  document.querySelectorAll("a[data-kakao-channel]").forEach((node) => {
    node.setAttribute("href", KAKAO_CHANNEL_URL);
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  });
}

if (indexButton && siteIndex) {
  toggleIndex(false);

  indexButton.addEventListener("click", () => {
    toggleIndex();
  });

  siteIndex.addEventListener("click", (event) => {
    if (event.target === siteIndex) {
      toggleIndex(false);
      return;
    }
    handleIndexLink(event);
  });
}

window.addEventListener("pageshow", () => {
  toggleIndex(false);
});

motionQuery.addEventListener("change", (event) => {
  reduceMotion = event.matches;
  requestTick();
});

window.addEventListener("pointermove", (event) => {
  setHand(event.clientX, event.clientY);
  requestTick();
}, { passive: true });

window.addEventListener("scroll", requestTick, { passive: true });
window.addEventListener("resize", () => {
  syncViewport();
  requestTick();
}, { passive: true });

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    toggleIndex(false);
  }
});

syncViewport();
bindContactLinks();
bindServiceReveal();
applyHand();
applyScroll();

function bindServiceReveal() {
  const stage = document.querySelector(".services-stage");
  const reveal = document.querySelector(".service-reveal");
  if (!stage || !reveal) {
    return;
  }

  stage.addEventListener("pointerover", (event) => {
    const step = event.target.closest(".page-step");
    if (!step || !stage.contains(step)) {
      return;
    }
    reveal.classList.add("is-on");
    reveal.dataset.mode = step.dataset.art || "";
  });

  stage.addEventListener("pointerleave", () => {
    reveal.classList.remove("is-on");
    delete reveal.dataset.mode;
  });
}
