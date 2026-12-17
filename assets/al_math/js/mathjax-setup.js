(function () {
  "use strict";

  if (window.__AL_MATH_ENABLED__ !== true) {
    window.MathJax = {
      startup: {
        typeset: false,
      },
    };
    return;
  }

  window.MathJax = {
    tex: {
      tags: "ams",
      processEscapes: true,
      inlineMath: [
        ["$", "$"],
        ["\\(", "\\)"],
      ],
    },
    options: {
      ignoreHtmlClass: "tex2jax_ignore",
      renderActions: {
        addCss: [
          200,
          function (doc) {
            const style = document.createElement("style");
            style.innerHTML = `
              .mjx-container {
                color: inherit;
              }
            `;
            document.head.appendChild(style);
          },
          "",
        ],
      },
    },
  };
})();
