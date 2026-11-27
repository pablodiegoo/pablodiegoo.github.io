/**
 * telemetry.js — Lightweight client-side telemetry engine for GA4.
 *
 * Tracks high-intent commercial, professional, and academic interactions
 * strictly in production (`pablodiegoo.github.io`):
 * - Autonomous XP onboarding handoffs (`advisory_handoff`)
 * - Segmented direct contact (`contact_whatsapp`, `contact_linkedin`, `contact_email`)
 * - Featured project card engagement (`view_featured_project`)
 * - Curriculum Vitae PDF downloads (`download_cv`)
 * - Site language switches (`switch_language`)
 * - Publication abstract view / BibTeX copy (`explore_publication`)
 * - Outbound credential / institutional verification clicks (`verify_credential`)
 *
 * Designed with zero external dependencies, strict URL domain parsing (CWE-20),
 * and safe guards for ad-blocked environments.
 */

(function () {
  "use strict";

  const PRODUCTION_HOSTNAME = "pablodiegoo.github.io";

  function isProductionHost() {
    return (
      typeof window !== "undefined" &&
      Boolean(window.location) &&
      window.location.hostname === PRODUCTION_HOSTNAME
    );
  }

  function sendEvent(eventName, params) {
    if (!isProductionHost()) return;
    if (typeof window.gtag === "function") {
      try {
        window.gtag("event", eventName, params);
      } catch (err) {
        // Fail silently in restricted or sandboxed contexts
      }
    }
  }

  function isAllowedDomain(hostname, domain) {
    return hostname === domain || hostname.endsWith("." + domain);
  }

  function matchesUserProfilePath(path, prefix) {
    return path === prefix || path.startsWith(prefix + "/");
  }

  function matchesHostRule(host, path, domains, pathPrefix) {
    const domainMatched = domains.some(function (domain) {
      return isAllowedDomain(host, domain);
    });
    if (!domainMatched) return false;
    return !pathPrefix || matchesUserProfilePath(path, pathPrefix);
  }

  function resolveTrack(el) {
    return (el && typeof el.getAttribute === "function" && el.getAttribute("data-cta-track")) || "general";
  }

  function inferLocation(el) {
    if (el && typeof el.closest === "function") {
      if (el.closest(".hero-badges")) return "hero_badges";
      if (el.closest(".footer-social")) return "footer_social";
    }
    return "page_body";
  }

  function resolveLocation(el) {
    return (
      (el && typeof el.getAttribute === "function" && el.getAttribute("data-cta-location")) ||
      inferLocation(el)
    );
  }

  function buildContactParams(anchor, href) {
    const params = {
      track: resolveTrack(anchor),
      cta_location: resolveLocation(anchor),
    };
    if (href) {
      params.link_url = href;
    }
    return params;
  }

  const CREDENTIAL_RULES = [
    { domain: "lattes.cnpq.br", type: "lattes" },
    { domain: "orcid.org", type: "orcid" },
    { domain: "ancord.org.br", type: "ancord" },
    { domain: "cvm.gov.br", type: "cvm" },
    { domain: "kaggle.com", pathPrefix: "/pablodiegoo", type: "kaggle" },
    { domain: "github.com", pathPrefix: "/pablodiegoo", type: "github_profile" },
  ];

  const OUTBOUND_TRACK_RULES = [
    {
      domains: ["cadastro.xpi.com.br"],
      event: "advisory_handoff",
      buildParams: function (anchor, href) {
        return {
          handoff_target: "xp_pf",
          cta_location: resolveLocation(anchor),
          link_url: href,
        };
      },
    },
    {
      domains: ["cadastro.xpempresas.com.br"],
      event: "advisory_handoff",
      buildParams: function (anchor, href) {
        return {
          handoff_target: "xp_pj",
          cta_location: resolveLocation(anchor),
          link_url: href,
        };
      },
    },
    {
      domains: ["wa.me", "api.whatsapp.com", "web.whatsapp.com"],
      event: "contact_whatsapp",
      buildParams: buildContactParams,
    },
    {
      domains: ["linkedin.com"],
      pathPrefix: "/in/pablodiegoo",
      event: "contact_linkedin",
      buildParams: buildContactParams,
    },
  ];

  const PUBLICATION_ACTIONS = [
    { selector: ".abstract.action-btn-pill", action: "toggle_abstract" },
    { selector: ".bibtex.action-btn-pill", action: "toggle_bibtex" },
  ];

  function resolveCredentialType(host, path) {
    const match = CREDENTIAL_RULES.find(function (rule) {
      return matchesHostRule(host, path, [rule.domain], rule.pathPrefix);
    });
    return match ? match.type : null;
  }

  function trackFeaturedProject(target) {
    const projectCard = target.closest(".featured-project-card");
    if (!projectCard) return;

    const href = projectCard.getAttribute("href") || "";
    const fallbackSlug = href.replace(/\/+$/, "").split("/").pop() || "unknown";
    const projectId = projectCard.getAttribute("data-project-id") || fallbackSlug;
    const rawTitle = (projectCard.textContent || "").trim();
    const projectTitle =
      projectCard.getAttribute("data-project-title") || (rawTitle ? rawTitle.slice(0, 120) : "unknown");

    sendEvent("view_featured_project", {
      project_id: projectId,
      project_title: projectTitle,
      cta_location: resolveLocation(projectCard),
      link_url: href,
    });
  }

  function trackExternalAndContactLinks(target) {
    const anchor = target.closest("a[href]");
    if (!anchor) return;

    const href = anchor.getAttribute("href") || "";
    if (href.trim().toLowerCase().startsWith("mailto:")) {
      sendEvent("contact_email", buildContactParams(anchor));
      return;
    }

    if (!href.startsWith("http://") && !href.startsWith("https://")) return;

    let parsedUrl;
    try {
      parsedUrl = new URL(href);
    } catch (err) {
      return;
    }

    const host = parsedUrl.hostname.toLowerCase();
    const path = parsedUrl.pathname.toLowerCase();

    const matchedRule = OUTBOUND_TRACK_RULES.find(function (rule) {
      return matchesHostRule(host, path, rule.domains, rule.pathPrefix);
    });
    if (matchedRule) {
      sendEvent(matchedRule.event, matchedRule.buildParams(anchor, href));
      return;
    }

    const credentialType = resolveCredentialType(host, path);
    if (credentialType) {
      sendEvent("verify_credential", {
        credential_type: credentialType,
        link_url: href,
      });
    }
  }

  function initTelemetry() {
    document.addEventListener("click", function (event) {
      const target = event.target;
      if (!target) return;

      // 1. Curriculum Vitae Downloads
      const cvLink = target.closest('a[href*=".pdf"], a[data-pdf-pt], a[data-pdf-en]');
      if (cvLink) {
        const href = cvLink.getAttribute("href") || "";
        if (href.includes("/assets/pdf/") || href.includes("CV_PabloDiego")) {
          const fileName = href.split("/").pop() || "";
          const isPt = href.includes("_PTBR") || href.includes("_pt");
          const isEn = href.includes("_EN") || href.includes("_en");
          const lang = isPt ? "pt-br" : isEn ? "en" : "unknown";
          let cvType = "custom";
          if (fileName.includes("Full")) cvType = "full";
          else if (fileName.includes("DataScience")) cvType = "data_science";
          else if (fileName.includes("MercadoFinanceiro")) cvType = "financial_markets";
          else if (fileName.includes("PesquisaOperacional")) cvType = "operations_research";

          sendEvent("download_cv", {
            file_name: fileName,
            cv_language: lang,
            cv_type: cvType,
            link_url: href,
          });
        }
      }

      // 2. Language Switcher
      const langLink = target.closest("a[title*='Switch to English'], a[title*='Mudar para Português'], .cv-lang-switcher button");
      if (langLink) {
        let targetLang = "unknown";
        if (langLink.hasAttribute("data-lang-btn")) {
          targetLang = langLink.getAttribute("data-lang-btn");
        } else {
          const text = (langLink.textContent || "").trim().toUpperCase();
          if (text === "EN") targetLang = "en";
          else if (text === "PT" || text === "PT-BR") targetLang = "pt-br";
        }
        sendEvent("switch_language", {
          target_language: targetLang,
        });
      }

      // 3. Publication Interactions (Abstracts & BibTeX)
      PUBLICATION_ACTIONS.forEach(function (pubAction) {
        const btn = target.closest(pubAction.selector);
        if (btn) {
          const pubItem = btn.closest(".pub-item");
          const pubKey = pubItem ? pubItem.id : "unknown";
          sendEvent("explore_publication", {
            action: pubAction.action,
            publication_id: pubKey,
          });
        }
      });

      // 4. Featured Project Cards
      trackFeaturedProject(target);

      // 5. Commercial Handoffs, Direct Contact & Credential Verification
      trackExternalAndContactLinks(target);
    });
  }

  function cleanUtmParams() {
    if (!isProductionHost()) return;
    if (
      !window.history ||
      typeof window.history.replaceState !== "function"
    ) {
      return;
    }

    const search = window.location.search || "";
    if (!search) return;

    const params = new URLSearchParams(search);
    const keysToDelete = [];
    params.forEach(function (_, key) {
      if (key.toLowerCase().startsWith("utm_")) {
        keysToDelete.push(key);
      }
    });

    if (keysToDelete.length === 0) return;

    keysToDelete.forEach(function (key) {
      params.delete(key);
    });

    const remainingSearch = params.toString();
    const pathname = window.location.pathname || "/";
    const hash = window.location.hash || "";
    const cleanedUrl =
      pathname + (remainingSearch ? "?" + remainingSearch : "") + hash;

    try {
      window.history.replaceState(null, "", cleanedUrl);
    } catch (err) {
      // Fail silently if history API is restricted
    }
  }

  function scheduleUtmCleanup() {
    if (!isProductionHost()) return;
    setTimeout(cleanUtmParams, 0);
  }

  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("load", scheduleUtmCleanup);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTelemetry);
  } else {
    initTelemetry();
  }
})();
