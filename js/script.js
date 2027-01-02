/**
 * HelperBoy — Everyday Help, Made Easy.
 * Dynamic service & independent per-service location rendering,
 * WhatsApp enquiry generation, Light/Dark theme persistence,
 * SEO structured data sync, and smooth navigation interactions.
 */

"use strict";

/* ==========================================================================
   1. Configuration Guard
   --------------------------------------------------------------------------
   `businessConfig` and `services` are loaded from `js/config.js` as the
   single source of truth.
   ========================================================================== */

const hasSiteConfig =
  typeof businessConfig !== "undefined" && typeof services !== "undefined";

if (!hasSiteConfig) {
  console.warn(
    "businessConfig or services is missing. Contact and service HTML fallbacks will be used."
  );
}

/* ==========================================================================
   2. Helper Utilities
   ========================================================================== */

/**
 * Builds a direct WhatsApp URL with an optional pre-filled message.
 * @param {string} [message]
 * @returns {string}
 */
function buildWhatsAppUrl(message = "") {
  const baseUrl = `https://wa.me/${businessConfig.whatsapp}`;
  if (!message) {
    return baseUrl;
  }
  return `${baseUrl}?text=${encodeURIComponent(message)}`;
}

/**
 * Formats a location object as "Location Name, City".
 * @param {{ name: string, city?: string }} location
 * @returns {string}
 */
function formatLocationLabel(location) {
  const city = location.city || businessConfig.city;
  return city ? `${location.name}, ${city}` : location.name;
}

/**
 * Builds a dynamic WhatsApp enquiry message for a specific service and location.
 * @param {{ name: string }} service
 * @param {{ name: string, city?: string }} location
 * @returns {string}
 */
function buildServiceWhatsAppMessage(service, location) {
  const locationLabel = formatLocationLabel(location);
  return `Hello ${businessConfig.name}, I am interested in ${service.name} in ${locationLabel}. Please share more details.`;
}

/**
 * Formats an E.164 phone number for clean display.
 * @param {string} phone
 * @returns {string}
 */
function formatPhoneDisplay(phone) {
  const cleaned = String(phone).trim();
  const indianMatch = cleaned.match(/^(\+91)(\d{10})$/);
  if (indianMatch) {
    return `${indianMatch[1]} ${indianMatch[2]}`;
  }
  return cleaned;
}

/**
 * Escapes HTML special characters for safe dynamic rendering.
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Creates a URL/DOM-safe slug from any string.
 * @param {string} value
 * @returns {string}
 */
function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/* ==========================================================================
   3. Service & Independent Location Selectors
   ========================================================================== */

/**
 * Returns only services with status: "active".
 * @returns {Array}
 */
function getActiveServices() {
  if (!Array.isArray(services)) return [];
  return services.filter((service) => service && service.status === "active");
}

/**
 * Returns only locations with status: "available" for a specific service.
 * Each service's locations are evaluated independently.
 * @param {object} service
 * @returns {Array}
 */
function getAvailableLocationsForService(service) {
  if (!service || !Array.isArray(service.locations)) return [];
  return service.locations.filter(
    (location) => location && location.status === "available"
  );
}

/**
 * Aggregates unique available locations across active services while preserving
 * the exact list of services available in each location.
 * @returns {Array<{ id: string, name: string, city: string, services: string[] }>}
 */
function getAggregatedServiceAreas() {
  const areaMap = new Map();

  getActiveServices().forEach((service) => {
    const availableLocations = getAvailableLocationsForService(service);
    availableLocations.forEach((location) => {
      const city = location.city || businessConfig.city;
      const key = `${location.name.trim().toLowerCase()}|${city
        .trim()
        .toLowerCase()}`;

      if (!areaMap.has(key)) {
        areaMap.set(key, {
          id: slugify(`${location.name}-${city}`),
          name: location.name,
          city,
          services: [],
        });
      }

      const entry = areaMap.get(key);
      if (!entry.services.includes(service.name)) {
        entry.services.push(service.name);
      }
    });
  });

  return Array.from(areaMap.values());
}

/* ==========================================================================
   4. Theme Switching (Light / Dark with localStorage persistence)
   ========================================================================== */

const THEME_STORAGE_KEY = "helperboy-theme";

function getPreferredTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "dark" || savedTheme === "light") {
      return savedTheme;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.setAttribute("data-bs-theme", theme);

  const isDark = theme === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
    btn.setAttribute("aria-pressed", String(isDark));
    const icon = btn.querySelector("[data-theme-icon]");
    if (icon) {
      icon.className = isDark ? "bi bi-sun-fill" : "bi bi-moon-stars-fill";
    }
  });
}

function initTheme() {
  const initialTheme = getPreferredTheme();
  applyTheme(initialTheme);

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
    });
  });
}

/* ==========================================================================
   5. Dynamic Service Rendering
   ========================================================================== */

function renderServiceCategoryFilters(activeServices, activeCategory) {
  const filterContainer = document.getElementById("serviceFiltersContainer");
  if (!filterContainer) return;

  const categories = [
    ...new Set(activeServices.map((service) => service.category).filter(Boolean)),
  ];

  // Display category filter buttons only when multiple categories are active
  if (categories.length <= 1) {
    filterContainer.innerHTML = "";
    filterContainer.classList.add("d-none");
    return;
  }

  filterContainer.classList.remove("d-none");
  const filterOptions = ["All", ...categories];

  filterContainer.innerHTML = filterOptions
    .map((category) => {
      const isActive = category === activeCategory;
      return `
        <button
          type="button"
          class="service-filter-btn ${isActive ? "active" : ""}"
          data-service-category="${escapeHtml(category)}"
          aria-pressed="${isActive}"
        >
          ${escapeHtml(category)}
        </button>
      `;
    })
    .join("");

  filterContainer.querySelectorAll("[data-service-category]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = btn.getAttribute("data-service-category") || "All";
      renderServices(chosen);
    });
  });
}

function createServiceHighlightsMarkup(highlights = []) {
  if (!Array.isArray(highlights) || highlights.length === 0) return "";
  return `
    <ul class="service-feature-list">
      ${highlights
        .map(
          (item) => `
            <li>
              <i class="bi bi-check-circle-fill" aria-hidden="true"></i>
              <span>${escapeHtml(item)}</span>
            </li>
          `
        )
        .join("")}
    </ul>
  `;
}

function createServiceMediaMarkup(service, isFeatured) {
  const mediaClass = isFeatured
    ? "service-card-media service-featured-media"
    : "service-card-media service-grid-media";

  if (service.image) {
    return `
      <div class="${mediaClass}">
        <img
          src="${escapeHtml(service.image)}"
          alt="${escapeHtml(service.imageAlt || service.name)}"
          width="1000"
          height="562"
          loading="lazy"
          decoding="async"
        />
      </div>
    `;
  }

  return `
    <div class="${mediaClass} service-media-fallback" aria-hidden="true">
      <div class="service-media-fallback-inner">
        <i class="bi bi-stars"></i>
        <span>${escapeHtml(service.category || businessConfig.name)}</span>
      </div>
    </div>
  `;
}

function createServiceLocationsMarkup(service, availableLocations) {
  if (availableLocations.length === 0) {
    return `
      <div class="service-unavailable-box" role="status">
        <i class="bi bi-info-circle-fill" aria-hidden="true"></i>
        <span>Currently unavailable in any location.</span>
      </div>
    `;
  }

  if (availableLocations.length === 1) {
    const label = formatLocationLabel(availableLocations[0]);
    return `
      <div class="service-locations-block">
        <span class="service-locations-label">Available Location</span>
        <div class="service-locations-list">
          <span class="service-meta-location">
            <i class="bi bi-geo-alt-fill" aria-hidden="true"></i>
            ${escapeHtml(label)}
          </span>
        </div>
      </div>
    `;
  }

  return `
    <div class="service-locations-block">
      <span class="service-locations-label">Available Locations (Select for WhatsApp enquiry)</span>
      <div
        class="service-locations-list"
        role="group"
        aria-label="Available locations for ${escapeHtml(service.name)}"
      >
        ${availableLocations
          .map((location, index) => {
            const label = formatLocationLabel(location);
            const isSelected = index === 0;
            return `
              <button
                type="button"
                class="service-location-chip ${isSelected ? "active" : ""}"
                data-location-option
                data-service-id="${escapeHtml(service.id)}"
                data-location-name="${escapeHtml(location.name)}"
                data-location-city="${escapeHtml(location.city || businessConfig.city)}"
                aria-pressed="${isSelected}"
              >
                <i class="bi bi-geo-alt-fill" aria-hidden="true"></i>
                ${escapeHtml(label)}
              </button>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function createServiceCtaMarkup(service, availableLocations, fullWidth) {
  if (availableLocations.length === 0) {
    return `
      <span class="service-cta-unavailable ${fullWidth ? "w-100" : ""}">
        <i class="bi bi-clock-history" aria-hidden="true"></i>
        Temporarily Unavailable
      </span>
    `;
  }

  const defaultLocation = availableLocations[0];
  const whatsappHref = buildWhatsAppUrl(
    buildServiceWhatsAppMessage(service, defaultLocation)
  );
  const locationLabel = formatLocationLabel(defaultLocation);

  return `
    <a
      href="${whatsappHref}"
      target="_blank"
      rel="noopener noreferrer"
      class="btn-hb-whatsapp ${fullWidth ? "w-100" : ""}"
      data-service-whatsapp-cta="${escapeHtml(service.id)}"
      aria-label="Enquire on WhatsApp about ${escapeHtml(service.name)} in ${escapeHtml(locationLabel)}"
    >
      <i class="bi bi-whatsapp" aria-hidden="true"></i>
      Enquire on WhatsApp
    </a>
  `;
}

function createServiceCardMarkup(service, isFeatured) {
  const availableLocations = getAvailableLocationsForService(service);
  const isAvailable = availableLocations.length > 0;
  const statusText = isAvailable
    ? service.statusLabel || "Currently Available"
    : "Currently Unavailable";
  const statusClass = isAvailable
    ? "status-badge"
    : "status-badge status-badge-unavailable";
  const titleId = `service-title-${escapeHtml(service.id)}`;

  const badgesMarkup = `
    <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
      <span class="${statusClass}">${escapeHtml(statusText)}</span>
      ${
        service.category
          ? `<span class="service-category-pill">
              <i class="bi bi-grid-fill" aria-hidden="true"></i>
              ${escapeHtml(service.category)}
            </span>`
          : ""
      }
    </div>
  `;

  if (isFeatured) {
    return `
      <div class="col-12 col-xl-10 mx-auto">
        <article class="service-card" data-service-card="${escapeHtml(service.id)}" aria-labelledby="${titleId}">
          <div class="row g-0 align-items-stretch">
            <div class="col-lg-6">
              ${createServiceMediaMarkup(service, true)}
            </div>
            <div class="col-lg-6 d-flex flex-column justify-content-center p-4 p-md-5">
              ${badgesMarkup}

              <h3 id="${titleId}" class="h3 mb-2">
                ${escapeHtml(service.name)}
              </h3>
              <p class="mb-0">${escapeHtml(service.description)}</p>

              ${createServiceHighlightsMarkup(service.highlights)}

              <div class="service-card-footer pt-3 border-top d-flex flex-column gap-3">
                ${createServiceLocationsMarkup(service, availableLocations)}
                <div>
                  ${createServiceCtaMarkup(service, availableLocations, false)}
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    `;
  }

  return `
    <div class="col-md-6 col-lg-4">
      <article class="service-card h-100 d-flex flex-column" data-service-card="${escapeHtml(service.id)}" aria-labelledby="${titleId}">
        ${createServiceMediaMarkup(service, false)}
        <div class="p-4 d-flex flex-column flex-grow-1">
          ${badgesMarkup}

          <h3 id="${titleId}" class="h4 mb-2">
            ${escapeHtml(service.name)}
          </h3>
          <p class="mb-0">${escapeHtml(service.description)}</p>

          ${createServiceHighlightsMarkup(service.highlights)}

          <div class="service-card-footer mt-auto pt-3 border-top d-flex flex-column gap-3">
            ${createServiceLocationsMarkup(service, availableLocations)}
            ${createServiceCtaMarkup(service, availableLocations, true)}
          </div>
        </div>
      </article>
    </div>
  `;
}

function bindServiceLocationSelectors(container, renderedServices) {
  const serviceById = new Map(
    renderedServices.map((service) => [String(service.id), service])
  );

  container.querySelectorAll("[data-location-option]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const serviceId = btn.getAttribute("data-service-id");
      const service = serviceById.get(String(serviceId));
      if (!service) return;

      const card = btn.closest("[data-service-card]");
      if (!card) return;

      // Update active state within this service card only
      card.querySelectorAll("[data-location-option]").forEach((chip) => {
        const isCurrent = chip === btn;
        chip.classList.toggle("active", isCurrent);
        chip.setAttribute("aria-pressed", String(isCurrent));
      });

      const selectedLocation = {
        name: btn.getAttribute("data-location-name") || "",
        city: btn.getAttribute("data-location-city") || businessConfig.city,
      };

      const cta = card.querySelector("[data-service-whatsapp-cta]");
      if (cta) {
        const locationLabel = formatLocationLabel(selectedLocation);
        cta.setAttribute(
          "href",
          buildWhatsAppUrl(buildServiceWhatsAppMessage(service, selectedLocation))
        );
        cta.setAttribute(
          "aria-label",
          `Enquire on WhatsApp about ${service.name} in ${locationLabel}`
        );
      }
    });
  });
}

function renderServices(selectedCategory = "All") {
  const container = document.getElementById("servicesContainer");
  if (!container) return;

  const activeServices = getActiveServices();
  renderServiceCategoryFilters(activeServices, selectedCategory);

  const filteredServices =
    selectedCategory === "All"
      ? activeServices
      : activeServices.filter((s) => s.category === selectedCategory);

  if (filteredServices.length === 0) {
    container.innerHTML = `
      <div class="col-12 col-lg-8 mx-auto text-center">
        <div class="area-card">
          <p class="mb-0">No services are currently active in this category.</p>
        </div>
      </div>
    `;
    return;
  }

  const isFeatured = filteredServices.length === 1;
  container.innerHTML = filteredServices
    .map((service) => createServiceCardMarkup(service, isFeatured))
    .join("");

  bindServiceLocationSelectors(container, filteredServices);
}

/* ==========================================================================
   6. Dynamic Service Areas Rendering (Derived from Active Services)
   ========================================================================== */

function renderServiceAreas() {
  const container = document.getElementById("serviceAreasContainer");
  const availableAreas = getAggregatedServiceAreas();

  // Keep footer "Currently Serving" synchronized with active service locations
  const footerServingEl = document.getElementById("footerCurrentlyServing");
  if (footerServingEl) {
    footerServingEl.textContent =
      availableAreas.length > 0
        ? availableAreas
            .map((area) => `${area.name}, ${area.city}`)
            .join(" • ")
        : `${businessConfig.city}, ${businessConfig.state}`;
  }

  if (!container) return;

  if (availableAreas.length === 0) {
    container.innerHTML = `
      <div class="col-12 col-lg-8 mx-auto text-center">
        <div class="area-card">
          <p class="mb-0">Service locations will be listed here as services become available.</p>
        </div>
      </div>
    `;
    return;
  }

  if (availableAreas.length === 1) {
    const area = availableAreas[0];
    const locationLabel = `${area.name}, ${area.city}`;
    const whatsappHref = buildWhatsAppUrl(
      `Hello ${businessConfig.name}, I am in ${locationLabel} and would like to enquire about your available services.`
    );
    const servicesListText = area.services.join(", ");

    container.innerHTML = `
      <div class="col-12 col-lg-8 mx-auto">
        <article class="area-card" aria-labelledby="area-title-${escapeHtml(area.id)}">
          <div class="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-4">
            <div class="d-flex align-items-start gap-3">
              <div class="area-pin-badge" aria-hidden="true">
                <i class="bi bi-geo-alt-fill"></i>
              </div>
              <div>
                <div class="mb-2">
                  <span class="status-badge">Currently Available</span>
                </div>
                <h3 id="area-title-${escapeHtml(area.id)}" class="h4 mb-1">
                  ${escapeHtml(locationLabel)}
                </h3>
                <p class="mb-0">
                  Available services: <strong>${escapeHtml(servicesListText)}</strong>
                </p>
              </div>
            </div>
            <a
              href="${whatsappHref}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-hb-outline flex-shrink-0"
            >
              <i class="bi bi-whatsapp" aria-hidden="true"></i>
              Connect on WhatsApp
            </a>
          </div>
        </article>
      </div>
    `;
    return;
  }

  container.innerHTML = availableAreas
    .map((area) => {
      const locationLabel = `${area.name}, ${area.city}`;
      const servicesListText = area.services.join(", ");
      return `
        <div class="col-md-6 col-lg-4">
          <article class="area-card h-100" aria-labelledby="area-title-${escapeHtml(area.id)}">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
              <div class="area-pin-badge" aria-hidden="true">
                <i class="bi bi-geo-alt-fill"></i>
              </div>
              <span class="status-badge">Currently Available</span>
            </div>
            <h3 id="area-title-${escapeHtml(area.id)}" class="h4 mb-1">
              ${escapeHtml(locationLabel)}
            </h3>
            <p class="mb-0">
              Available services: <strong>${escapeHtml(servicesListText)}</strong>
            </p>
          </article>
        </div>
      `;
    })
    .join("");
}

/* ==========================================================================
   7. Sync Centralized Business Info Across Page
   ========================================================================== */

function syncBusinessInfo() {
  const formattedPhone = formatPhoneDisplay(businessConfig.phone);
  const callHref = `tel:${businessConfig.phone}`;
  const emailHref = `mailto:${businessConfig.email}`;

  document.querySelectorAll("[data-whatsapp-link]").forEach((link) => {
    const customMessage = link.getAttribute("data-whatsapp-message");
    link.setAttribute(
      "href",
      buildWhatsAppUrl(customMessage || businessConfig.defaultWhatsAppMessage)
    );
  });

  document.querySelectorAll("[data-phone-link]").forEach((link) => {
    link.setAttribute("href", callHref);
  });

  document.querySelectorAll("[data-phone-text]").forEach((el) => {
    el.textContent = formattedPhone;
  });

  document.querySelectorAll("[data-email-link]").forEach((link) => {
    link.setAttribute("href", emailHref);
  });

  document.querySelectorAll("[data-email-text]").forEach((el) => {
    el.textContent = businessConfig.email;
  });

  if (businessConfig.social) {
    if (businessConfig.social.facebook) {
      document.querySelectorAll("[data-facebook-link]").forEach((link) => {
        link.setAttribute("href", businessConfig.social.facebook);
      });
    }
    if (businessConfig.social.instagram) {
      document.querySelectorAll("[data-instagram-link]").forEach((link) => {
        link.setAttribute("href", businessConfig.social.instagram);
      });
    }
  }

  document.querySelectorAll("[data-brand-name]").forEach((el) => {
    el.textContent = businessConfig.name;
  });

  document.querySelectorAll("[data-brand-tagline]").forEach((el) => {
    el.textContent = businessConfig.tagline;
  });

  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

/**
 * Dynamically synchronizes SEO metadata and LocalBusiness JSON-LD structured
 * data from businessConfig and active services with their independent locations.
 */
function syncSeoAndStructuredData() {
  const activeServicesWithLocations = getActiveServices()
    .map((service) => ({
      service,
      availableLocations: getAvailableLocationsForService(service),
    }))
    .filter((entry) => entry.availableLocations.length > 0);

  const availableAreas = getAggregatedServiceAreas();

  // Keep homepage canonical & Open Graph URLs synchronized with businessConfig.
  // Legal pages keep their own page-specific URLs.
  const isHomePage = Boolean(document.getElementById("localBusinessJsonLd"));
  const canonicalEl = document.querySelector('link[rel="canonical"]');
  if (isHomePage && canonicalEl && businessConfig.websiteUrl) {
    canonicalEl.setAttribute("href", businessConfig.websiteUrl);
  }
  const ogUrlEl = document.querySelector('meta[property="og:url"]');
  if (isHomePage && ogUrlEl && businessConfig.websiteUrl) {
    ogUrlEl.setAttribute("content", businessConfig.websiteUrl);
  }
  const ogSiteNameEl = document.querySelector('meta[property="og:site_name"]');
  if (ogSiteNameEl && businessConfig.name) {
    ogSiteNameEl.setAttribute("content", businessConfig.name);
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: businessConfig.name,
    description: `${businessConfig.name} offers morning car cleaning at the doorstep in Sector 14, ${businessConfig.city}, ${businessConfig.state}.`,
    url: businessConfig.websiteUrl,
    email: businessConfig.email,
    telephone: businessConfig.phone,
    address: {
      "@type": "PostalAddress",
      addressLocality: businessConfig.city,
      addressRegion: businessConfig.state,
      addressCountry: businessConfig.countryCode || businessConfig.country,
    },
  };

  if (businessConfig.social) {
    const socialLinks = Object.values(businessConfig.social).filter(Boolean);
    if (socialLinks.length > 0) {
      structuredData.sameAs = socialLinks;
    }
  }

  if (availableAreas.length > 0) {
    structuredData.areaServed =
      availableAreas.length === 1
        ? {
            "@type": "Place",
            name: `${availableAreas[0].name}, ${availableAreas[0].city}`,
          }
        : availableAreas.map((area) => ({
            "@type": "Place",
            name: `${area.name}, ${area.city}`,
          }));
  }

  if (activeServicesWithLocations.length > 0) {
    structuredData.hasOfferCatalog = {
      "@type": "OfferCatalog",
      name: "Morning Car Cleaning",
      itemListElement: activeServicesWithLocations.map(
        ({ service, availableLocations }) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: service.name,
            serviceType: service.category,
            description: service.description,
            areaServed:
              availableLocations.length === 1
                ? {
                    "@type": "Place",
                    name: formatLocationLabel(availableLocations[0]),
                  }
                : availableLocations.map((location) => ({
                    "@type": "Place",
                    name: formatLocationLabel(location),
                  })),
          },
        })
      ),
    };
  }

  let jsonLdScript = document.getElementById("localBusinessJsonLd");
  if (!jsonLdScript) {
    jsonLdScript = document.createElement("script");
    jsonLdScript.id = "localBusinessJsonLd";
    jsonLdScript.type = "application/ld+json";
    document.head.appendChild(jsonLdScript);
  }
  jsonLdScript.textContent = JSON.stringify(structuredData, null, 2);
}

/* ==========================================================================
   8. Navigation Interactions & Smooth Scrolling
   ========================================================================== */

function initNavigation() {
  const navbar = document.getElementById("mainNavbar");
  const navCollapseEl = document.getElementById("navbarNav");
  const navLinks = document.querySelectorAll('#navbarNav a.nav-link[href^="#"]');

  // Subtle shadow & border once user scrolls
  const handleScroll = () => {
    if (!navbar) return;
    navbar.classList.toggle("is-scrolled", window.scrollY > 16);
  };
  handleScroll();
  window.addEventListener("scroll", handleScroll, { passive: true });

  const setNavToggleState = (isOpen) => {
    document.querySelectorAll(".navbar-toggler").forEach((btn) => {
      btn.setAttribute("aria-expanded", String(isOpen));
      btn.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
      );
      const icon = btn.querySelector("[data-nav-toggle-icon]");
      if (icon) {
        icon.className = isOpen ? "bi bi-x-lg fs-4" : "bi bi-list fs-4";
      }
    });
  };

  if (navCollapseEl) {
    navCollapseEl.addEventListener("shown.bs.collapse", () => {
      setNavToggleState(true);
    });
    navCollapseEl.addEventListener("hidden.bs.collapse", () => {
      setNavToggleState(false);
    });
  }

  // Close mobile menu after clicking any anchor link
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (
        navCollapseEl &&
        navCollapseEl.classList.contains("show") &&
        window.bootstrap &&
        window.bootstrap.Collapse
      ) {
        const instance =
          window.bootstrap.Collapse.getOrCreateInstance(navCollapseEl);
        instance.hide();
      }
    });
  });

  // Highlight active navigation section on scroll
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  if ("IntersectionObserver" in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            const isMatch = link.getAttribute("href") === `#${id}`;
            link.classList.toggle("active", isMatch);
            if (isMatch) {
              link.setAttribute("aria-current", "page");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      {
        rootMargin: "-30% 0px -60% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));
  }
}

/* ==========================================================================
   9. Scroll Reveal Animations
   ========================================================================== */

function initScrollReveal() {
  const revealItems = document.querySelectorAll(".reveal");
  if (revealItems.length === 0) return;

  if (!("IntersectionObserver" in window)) {
    return;
  }

  document.documentElement.classList.add("scroll-reveal");

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -30px 0px",
    }
  );

  revealItems.forEach((item) => observer.observe(item));
}

/* ==========================================================================
   9.5. Car Type Pricing Selector
   ========================================================================== */

function formatInrPrice(amount) {
  return `\u20B9${amount.toLocaleString("en-IN")}`;
}

/**
 * Launch offer is 50% off the first month. Existing hatchback prices use
 * whole rupees by dropping the half-rupee remainder: 799 → 399, 999 → 499.
 * @param {number} regularPrice
 * @returns {number}
 */
function getFirstMonthOfferPrice(regularPrice) {
  return Math.floor(regularPrice / 2);
}

function initCarTypePricing() {
  const carTypeInputs = document.querySelectorAll('input[name="carType"]');
  const regularPriceEls = document.querySelectorAll("[data-plan-regular-price]");
  const firstMonthPriceEls = document.querySelectorAll("[data-plan-first-month-price]");

  if (carTypeInputs.length === 0 || regularPriceEls.length === 0) return;

  const SUV_SURCHARGE = 100;

  function updatePrices(carType) {
    const selectedType = carType === "suv" ? "suv" : "hatchback";
    const extra = selectedType === "suv" ? SUV_SURCHARGE : 0;

    regularPriceEls.forEach((el) => {
      const basePrice = Number(el.getAttribute("data-plan-regular-price"));
      if (Number.isNaN(basePrice)) return;
      el.textContent = formatInrPrice(basePrice + extra);
    });

    firstMonthPriceEls.forEach((el) => {
      const basePrice = Number(el.getAttribute("data-plan-first-month-price"));
      if (Number.isNaN(basePrice)) return;
      el.textContent = formatInrPrice(getFirstMonthOfferPrice(basePrice + extra));
    });
  }

  carTypeInputs.forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) {
        updatePrices(input.value);
      }
    });
  });

  const checkedInput = document.querySelector('input[name="carType"]:checked');
  updatePrices(checkedInput ? checkedInput.value : "hatchback");
}

/* ==========================================================================
   10. Bootstrap Application
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  if (hasSiteConfig) {
    syncBusinessInfo();
    renderServices();
    renderServiceAreas();
    syncSeoAndStructuredData();
  }
  initNavigation();
  initScrollReveal();
  initCarTypePricing();
});
