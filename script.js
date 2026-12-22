/* Deise Oliveira | interactions for the static portfolio */
(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Theme toggle: remembers the recruiter's choice for the current browser.
  const themeToggle = $("#themeToggle");
  themeToggle?.addEventListener("click", () => {
    const light = document.body.classList.toggle("light-theme");
    themeToggle.setAttribute("aria-pressed", String(light));
    themeToggle.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    $(".theme-icon", themeToggle).textContent = light ? "☾" : "☼";
    $(".theme-label", themeToggle).textContent = light ? "DARK MODE" : "LIGHT MODE";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#ececec" : "#050505");
  });

  // Live clocks use IANA time zones, so daylight-saving changes are handled automatically.
  const clockFormatters = {
    et: new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
    pt: new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
    brt: new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
    weekday: new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short" }),
    hour: new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", hour12: false })
  };
  function updateClocks() {
    const now = new Date();
    $("#timeET").textContent = clockFormatters.et.format(now);
    $("#timePT").textContent = clockFormatters.pt.format(now);
    $("#timeBRT").textContent = clockFormatters.brt.format(now);
    const day = clockFormatters.weekday.format(now);
    const hour = Number(clockFormatters.hour.format(now));
    const open = !["Sat", "Sun"].includes(day) && hour >= 9 && hour < 17;
    $("#businessStatus").textContent = open ? "U.S. business hours: Online / Ready" : "Outside core U.S. business hours";
    $("#businessDot").style.background = open ? "#a7f3c0" : "#a3a3a3";
    $("#businessDot").style.boxShadow = open ? "0 0 12px rgba(167,243,192,.6)" : "none";
  }
  updateClocks();
  window.setInterval(updateClocks, 1000);

  // Scroll reveals. If IntersectionObserver is unavailable, content remains visible.
  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    revealItems.forEach((item, index) => {
      item.style.transitionDelay = `${Math.min(index % 4, 3) * 65}ms`;
      revealObserver.observe(item);
    });
  } else {
    revealItems.forEach(item => item.classList.add("is-visible"));
  }

  // Experience accordion: each role can be opened independently.
  $$("[data-experience]").forEach(card => {
    const toggle = $(".experience-toggle", card);
    const details = $(".experience-details", card);
    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      details.hidden = expanded;
      $(".expand-icon", toggle).textContent = expanded ? "+" : "−";
    });
  });

  // Category filters keep the timeline compact for quick recruiter scanning.
  const filterButtons = $$(".filter-button");
  const experienceCards = $$("[data-experience]");
  filterButtons.forEach(button => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filterButtons.forEach(item => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      let visible = 0;
      experienceCards.forEach(card => {
        const show = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !show);
        if (show) visible++;
      });
      $("#filterEmpty").hidden = visible !== 0;
    });
  });

  // Copy-to-clipboard with a fallback for browsers that block the Clipboard API.
  const toast = $("#toast");
  let toastTimer;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2100);
  }
  async function copyText(value) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const field = document.createElement("textarea");
        field.value = value;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const success = document.execCommand("copy");
        field.remove();
        if (!success) throw new Error("Copy command failed");
      }
      showToast("Copied to clipboard");
    } catch (error) {
      showToast("Copy unavailable. Please select the contact text.");
    }
  }
  $$("[data-copy]").forEach(button => button.addEventListener("click", () => copyText(button.dataset.copy)));

  // Bottom dock follows the section currently in view.
  const dockLinks = $$(".dock-link");
  const sections = dockLinks.map(link => $(link.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          dockLinks.forEach(link => {
            const active = link.getAttribute("href") === `#${entry.target.id}`;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        }
      });
    }, { rootMargin: "-35% 0px -50% 0px", threshold: 0 });
    sections.forEach(section => sectionObserver.observe(section));
  }

  // Glass-card pointer reflection and restrained 3D tilt, desktop only.
  if (finePointer && !reduceMotion) {
    $$(".tilt-card").forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const px = x / rect.width;
        const py = y / rect.height;
        card.style.setProperty("--mx", `${px * 100}%`);
        card.style.setProperty("--my", `${py * 100}%`);
        card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 3.5}deg) rotateY(${(px - 0.5) * 4}deg) translateY(-2px)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
        card.style.setProperty("--mx", "50%");
        card.style.setProperty("--my", "0%");
      });
    });

    // Subtle page-level cursor aura.
    const cursor = $(".cursor-glow");
    window.addEventListener("pointermove", event => {
      cursor.style.left = `${event.clientX}px`;
      cursor.style.top = `${event.clientY}px`;
      cursor.style.opacity = ".8";
    }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.style.opacity = "0");

    // Magnetic CTA movement is intentionally tiny to avoid fighting the pointer.
    $$(".magnetic").forEach(button => {
      button.addEventListener("pointermove", event => {
        const rect = button.getBoundingClientRect();
        const dx = event.clientX - rect.left - rect.width / 2;
        const dy = event.clientY - rect.top - rect.height / 2;
        button.style.transform = `translate(${dx * .07}px, ${dy * .1}px)`;
      });
      button.addEventListener("pointerleave", () => button.style.transform = "");
    });
  }

  $("#year").textContent = new Date().getFullYear();
})();
