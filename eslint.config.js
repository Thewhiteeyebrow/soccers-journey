// Lint rules for the hand-written scripts. Run with: npm run lint
// Generated files (translated copies, museum data) are left out: fix their source instead.
const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  {
    ignores: [
      "node_modules/**",
      "src/player-map/**", // pieces of one script: the joined file assets/journey/player-map.js is linted instead
      "assets/journey/sharepost.*.js", // written by i18n/build_lang.py
      "museum/data*.js",
      "museum/paths.js",
      "museum/years.js", // data, not logic
      "es/**",
      "fr/**",
      "pt/**",
    ],
  },
  js.configs.recommended,
  {
    files: ["assets/**/*.js", "museum/app.js", "count.js"],
    languageOptions: { sourceType: "script", globals: { ...globals.browser } },
  },
  {
    files: ["build.js", "films.js", "layout.js", "eslint.config.js", "scripts/**/*.js", "test/**/*.js"],
    languageOptions: { sourceType: "commonjs", globals: { ...globals.node } },
  },
  {
    // The museum app reads the exhibit data that the data files define before it loads.
    files: ["museum/app.js"],
    languageOptions: {
      globals: Object.fromEntries(
        ["EV", "V", "TRACKS", "THREADS", "SPANS", "ERAS", "FB", "REG", "USYS", "MORE", "DEC", "SJPost"].map(n => [
          n,
          "readonly",
        ]),
      ),
    },
  },
  {
    rules: {
      "no-empty": ["error", { allowEmptyCatch: true }],
      // Leftover names are reported, not fatal, until the older files are cleaned.
      "no-unused-vars": [
        "warn",
        { caughtErrors: "none", argsIgnorePattern: "^_", varsIgnorePattern: "^(SJ|\\$|esc|sha|pp|keys|sign)$" },
      ],
    },
  },
  {
    // The Player Map script hands these names to itself through window.
    files: ["assets/journey/player-map.js"],
    languageOptions: {
      globals: Object.fromEntries(
        [
          "sjAskNow",
          "sjAskAbout",
          "drawSeasonTrails",
          "openCheckin",
          "fmtRate",
          "sjPassport",
          "sjDecision",
          "sjPlace",
          "EV",
        ].map(n => [n, "writable"]),
      ),
    },
    rules: { "no-unused-vars": "off", "no-redeclare": "off" },
  },
];
