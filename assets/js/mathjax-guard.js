(function () {
  "use strict";

  if (window.__AL_MATH_ENABLED__ !== true) {
    window.MathJax = {
      startup: {
        typeset: false,
      },
    };
    if (document.documentElement) {
      document.documentElement.classList.add("tex2jax_ignore");
    }
    if (document.body) {
      document.body.classList.add("tex2jax_ignore");
    }
    return;
  }

  var cfg = window.MathJax || {};
  cfg.tex = Object.assign({}, cfg.tex || {}, {
    processEscapes: true,
  });
  cfg.options = Object.assign({}, cfg.options || {}, {
    ignoreHtmlClass: "tex2jax_ignore",
  });
  window.MathJax = cfg;
})();
