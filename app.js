const form = document.querySelector("#enquiry-form");
const serviceSelect = document.querySelector("#service");
const emailInput = document.querySelector("#email");
const emailError = document.querySelector("#email-error");
const formStatus = document.querySelector("#form-status");

document.addEventListener("visibilitychange", () => {
  document.documentElement.classList.toggle("page-hidden", document.hidden);
});

if (form && emailInput && emailError && formStatus) {
  const params = new URLSearchParams(window.location.search);
  const requestedService = params.get("service");
  const requestedDestination = params.get("destination");
  if (serviceSelect && requestedService) {
    const option = [...serviceSelect.options].find((item) => item.value.toLowerCase() === requestedService.toLowerCase());
    if (option) serviceSelect.value = option.value;
  }
  const destinationInput = form.querySelector('[name="destination"]');
  if (destinationInput && requestedDestination) destinationInput.value = requestedDestination;

  emailInput.addEventListener("input", () => {
    emailInput.setCustomValidity("");
    emailError.textContent = "";
  });

  emailInput.addEventListener("invalid", () => {
    const message = emailInput.validity.valueMissing
      ? "Enter your email so we can reply."
      : "Enter a valid email so we can reply.";
    emailInput.setCustomValidity(message);
    emailError.textContent = message;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!emailInput.validity.valid) {
      emailError.textContent = "Enter a valid email so we can reply.";
      emailInput.focus();
      return;
    }

    const data = new FormData(form);
    const lines = [
      "Hello Wingspan Travels, I'd like to make an enquiry.",
      "",
      `Name: ${data.get("name")}`,
      `Email: ${data.get("email")}`,
      `Phone: ${data.get("phone") || "Not provided"}`,
      `Service: ${data.get("service") || "Not specified"}`,
      `Destination: ${data.get("destination") || "Not specified"}`,
      `Travel dates: ${data.get("travel-date") || "Not specified"}`,
      `Travellers: ${data.get("travellers") || "Not specified"}`,
      `Message: ${data.get("message")}`,
    ];
    const whatsappUrl = new URL("https://wa.me/2348058706268");
    whatsappUrl.searchParams.set("text", lines.join("\n"));
    const submitButton = form.querySelector('[type="submit"]');
    let whatsappWindow = null;

    // Reserve a tab during the user's click so the later save request won't
    // make the WhatsApp handoff look like a blocked popup.
    try {
      whatsappWindow = window.open("about:blank", "_blank");
      if (whatsappWindow) {
        whatsappWindow.opener = null;
        whatsappWindow.document.title = "Preparing your WhatsApp enquiry";
        whatsappWindow.document.body.textContent = "Saving your enquiry, then opening WhatsApp…";
      }
    } catch {
      whatsappWindow = null;
    }

    submitButton.disabled = true;
    formStatus.textContent = "Saving your enquiry before opening WhatsApp…";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);

    fetch("/api/enquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.get("name"),
        email: data.get("email"),
        phone: data.get("phone"),
        service: data.get("service"),
        destination: data.get("destination"),
        travelDate: data.get("travel-date"),
        travellers: data.get("travellers"),
        message: data.get("message"),
        company_website: data.get("company_website"),
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.ok !== true) {
          throw new Error(result.error || "The enquiry could not be saved.");
        }
        formStatus.textContent = "Your enquiry was saved. WhatsApp is ready; review the message and tap Send to contact our team.";
        if (whatsappWindow && !whatsappWindow.closed) {
          whatsappWindow.location.replace(whatsappUrl.href);
        } else {
          window.location.assign(whatsappUrl.href);
        }
      })
      .catch(() => {
        formStatus.textContent = "We couldn't save your enquiry to the sheet. WhatsApp will still open so you can send it to the team.";
        submitButton.disabled = false;
        if (whatsappWindow && !whatsappWindow.closed) {
          whatsappWindow.location.replace(whatsappUrl.href);
        } else {
          window.location.assign(whatsappUrl.href);
        }
      })
      .finally(() => window.clearTimeout(timeout));
  });
}

document.querySelectorAll("[data-year], #year").forEach((year) => {
  year.textContent = new Date().getFullYear();
});

(() => {
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.append(progress);

  const backToTop = document.createElement("a");
  backToTop.className = "back-to-top";
  backToTop.href = document.querySelector("#top") ? "#top" : "#main";
  backToTop.setAttribute("aria-label", "Back to top");
  backToTop.innerHTML = '<span aria-hidden="true">↑</span>';
  document.body.append(backToTop);

  const toast = document.createElement("div");
  toast.className = "copy-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.append(toast);

  let ticking = false;
  const updatePageDecorations = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progressAmount = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    progress.style.transform = `scaleX(${progressAmount})`;
    const footer = document.querySelector(".site-footer");
    const footerOnScreen = footer && footer.getBoundingClientRect().top < window.innerHeight;
    backToTop.classList.toggle("is-visible", window.scrollY > 600 && !footerOnScreen);
    ticking = false;
  };
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updatePageDecorations);
  };
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  updatePageDecorations();

  let toastTimer;
  const phoneLinks = document.querySelectorAll('a[href^="tel:"]');
  if (navigator.clipboard?.writeText && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    phoneLinks.forEach((link) => link.addEventListener("click", async (event) => {
      event.preventDefault();
      const phoneNumber = link.href.slice(4);
      try {
        await navigator.clipboard.writeText(phoneNumber);
        toast.textContent = "Number copied";
        toast.classList.add("is-visible");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2000);
      } catch {
        window.location.href = link.href;
      }
    }));
  }

  document.querySelectorAll("img:not(.hero-image)").forEach((image) => {
    if (image.complete) return;
    image.classList.add("image-loading");
    image.addEventListener("load", () => image.classList.remove("image-loading"), { once: true });
    image.addEventListener("error", () => image.classList.remove("image-loading"), { once: true });
  });
})();

(() => {
  const siteHeader = document.querySelector(".site-header");
  const homeHero = document.querySelector(".home-page #top");
  const mobileEnquire = document.querySelector(".home-page .mobile-enquire");
  const updateHeaderShadow = () => siteHeader?.classList.toggle("has-scrolled", window.scrollY > 40);
  const updateMobileEnquire = () => {
    if (!mobileEnquire || !homeHero) return;
    mobileEnquire.classList.toggle("is-visible", homeHero.getBoundingClientRect().bottom <= window.innerHeight * 0.45);
  };
  updateHeaderShadow();
  updateMobileEnquire();
  if (mobileEnquire && homeHero) document.documentElement.classList.add("mobile-cta-ready");
  window.addEventListener("scroll", updateHeaderShadow, { passive: true });
  window.addEventListener("scroll", updateMobileEnquire, { passive: true });
  window.addEventListener("resize", updateMobileEnquire, { passive: true });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!reducedMotion.matches) document.documentElement.classList.add("page-motion-ready");
  if (reducedMotion.matches || !("IntersectionObserver" in window)) return;

  const revealQueue = [];
  const revealInterval = 120;
  let revealTimer;
  let observer;
  let serviceImageObserver;
  let activeImageMotion;
  const visibleImageTargets = new Set();

  const addSequence = (root, selectors) => {
    const elements = selectors.flatMap((selector) => [...root.querySelectorAll(selector)]);
    elements.forEach((element) => element.classList.add("motion-reveal"));
    return elements;
  };

  const pagePlans = [
    { root: document.querySelector(".page-hero-inner"), selectors: [".eyebrow", "h1", "p", ".page-hero-actions"] },
    { root: document.querySelector("#services"), selectors: [".section-intro", ".service-row"] },
    { root: document.querySelector("#how-it-works"), selectors: [".section-intro", ".steps li"] },
    { root: document.querySelector("#trust"), selectors: [".trust-topline", "#trust-title", ".trust-stamp", ".owner-line", ".trust-list li"] },
    { root: document.querySelector("#visit"), selectors: [".map-panel", ".visit-copy .section-intro", ".contact-detail", ".visit-actions"] },
    { root: document.querySelector("#enquire"), selectors: [".enquire-copy", ".enquire-form"] },
    { root: document.querySelector(".site-footer"), selectors: [".footer-main > div", ".footer-bottom > span"] },
    { root: document.querySelector(".service-cards"), selectors: [".service-card"] },
    { root: document.querySelector(".confidence-grid"), selectors: [".confidence-copy", ".confidence-steps li"] },
    { root: document.querySelector(".destination-page-grid"), selectors: [".destination-card"] },
    { root: document.querySelector(".destination-mini-grid"), selectors: [".destination-mini"] },
    { root: document.querySelector(".destination-teaser"), selectors: [".section-heading-row", ".destination-mini"] },
    { root: document.querySelector(".safety-list"), selectors: ["li"] },
    { root: document.querySelector(".trust-list"), selectors: ["li"] },
    { root: document.querySelector(".about-story-grid"), selectors: [".about-image-wrap", ".about-story-copy"] },
    { root: document.querySelector(".about-trust-panel"), selectors: [".about-trust-intro", ".safety-list li"] },
    { root: document.querySelector(".process-cards"), selectors: ["li"] },
    { root: document.querySelector(".contact-layout"), selectors: [".contact-information", ".contact-map"] },
    { root: document.querySelector(".contact-enquiry-grid"), selectors: [".enquiry-intro", ".enquire-form"] },
    { root: document.querySelector(".confidence-section"), selectors: [".confidence-copy", ".confidence-steps li"] },
    { root: document.querySelector(".destination-note"), selectors: ["div", "p"] },
    { root: document.querySelector(".process-section"), selectors: [".section-heading", ".process-cards li"] },
    { root: document.querySelector(".about-principles"), selectors: [".section-heading", ".principle-grid article"] },
  ].concat(
    [...document.querySelectorAll(".service-detail-section")].map((root) => ({
      root,
      selectors: [".service-detail-image", ".service-detail-copy"],
    })),
  ).filter((plan) => plan.root);

  const hero = document.querySelector("#top");
  const heroSequence = hero
    ? addSequence(hero, ["h1", ".hero-subtitle", ".hero-actions"])
    : [];

  pagePlans.forEach((plan) => {
    plan.elements = addSequence(plan.root, plan.selectors);
  });

  const enqueue = (elements, interval = revealInterval) => {
    elements.forEach((element) => {
      if (element.classList.contains("motion-queued")) return;
      element.classList.add("motion-queued");
      revealQueue.push({ element, interval });
    });
    revealNext();
  };

  const revealNext = () => {
    if (revealTimer || !revealQueue.length || reducedMotion.matches) return;
    const queuedReveal = revealQueue.shift();
    queuedReveal.element.classList.add("is-visible");
    revealTimer = window.setTimeout(() => {
      revealTimer = undefined;
      revealNext();
    }, queuedReveal.interval);
  };

  try {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const plan = pagePlans.find((item) => item.root === entry.target);
        if (plan) enqueue(plan.elements);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    serviceImageObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleImageTargets.add(entry.target);
        else visibleImageTargets.delete(entry.target);
      });
      if (activeImageMotion && !visibleImageTargets.has(activeImageMotion)) {
        activeImageMotion.classList.remove("image-in-view");
        activeImageMotion = undefined;
      }
      if (!activeImageMotion) {
        activeImageMotion = visibleImageTargets.values().next().value;
        activeImageMotion?.classList.add("image-in-view");
      }
    }, { threshold: 0.1 });

    pagePlans.forEach((plan) => observer.observe(plan.root));
  document.querySelectorAll(".service-row, .service-card, .service-detail-image, .destination-card-image, .destination-mini").forEach((row) => serviceImageObserver.observe(row));
    document.documentElement.classList.add("motion-ready");
  enqueue(heroSequence, 100);
  } catch {
    document.documentElement.classList.remove("motion-ready");
    observer?.disconnect();
    serviceImageObserver?.disconnect();
    return;
  }

  reducedMotion.addEventListener?.("change", (event) => {
    if (!event.matches) return;
    observer.disconnect();
    serviceImageObserver.disconnect();
    window.clearTimeout(revealTimer);
    revealQueue.length = 0;
    document.documentElement.classList.remove("motion-ready");
  });

  let pageLoaded = document.readyState === "complete";
  let launcherObserver;
  let launcherTimeout;

  const pulseChatLauncher = () => {
    if (!pageLoaded || reducedMotion.matches) return false;
    const launcher = document.querySelector(".bpFabWrapper");
    if (!launcher) return false;
    launcher.classList.add("chat-pulse-once");
    launcherObserver?.disconnect();
    window.clearTimeout(launcherTimeout);
    return true;
  };

  launcherObserver = new MutationObserver(pulseChatLauncher);
  launcherObserver.observe(document.body, { childList: true, subtree: true });
  window.addEventListener("load", () => {
    pageLoaded = true;
    if (pulseChatLauncher()) return;
    launcherTimeout = window.setTimeout(() => launcherObserver.disconnect(), 12000);
  }, { once: true });
})();
