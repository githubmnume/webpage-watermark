/**
 * Locked defaults for Webpage Watermark extension.
 * Env presets: CN gray / Test blue / QA yellow / Prod red.
 */
(function (global) {
  const W = (global.Watermark = global.Watermark || {});

  W.DEFAULT_COLOR = "#999999";
  W.DEFAULT_OPACITY = 0.28;
  W.DEFAULT_FONT_SIZE = 16;
  W.DEFAULT_DENSITY = 140;
  W.DEFAULT_ENABLED = true;
  W.DEFAULT_LANG = "zh";
  W.USERNAME_FALLBACK = { zh: "未登录", en: "Guest" };

  /** Region / env color presets — keep in sync with demo/cn-vs-global-watermark.html */
  W.ENV_PRESETS = Object.freeze({
    cn: Object.freeze({
      id: "cn",
      color: "#64748B",
      textZh: "Aliyun · {username}",
      textEn: "Aliyun · {username}",
    }),
    test: Object.freeze({
      id: "test",
      color: "#3B82F6",
      textZh: "AWS Test · {username}",
      textEn: "AWS Test · {username}",
    }),
    qa: Object.freeze({
      id: "qa",
      color: "#EAB308",
      textZh: "AWS QA · {username}",
      textEn: "AWS QA · {username}",
    }),
    prod: Object.freeze({
      id: "prod",
      color: "#EF4444",
      textZh: "AWS Prod · {username}",
      textEn: "AWS Prod · {username}",
    }),
  });

  W.createEmptyConfig = function createEmptyConfig() {
    const now = Date.now();
    return {
      id: `cfg_${now}_${Math.random().toString(36).slice(2, 8)}`,
      domains: [],
      domain: "", // legacy display helper; prefer domains[]
      text: "AWS Prod · {username}",
      username: "",
      color: W.DEFAULT_COLOR,
      opacity: W.DEFAULT_OPACITY,
      fontSize: W.DEFAULT_FONT_SIZE,
      density: W.DEFAULT_DENSITY,
      enabled: W.DEFAULT_ENABLED,
      createdAt: now,
      updatedAt: now,
    };
  };

  /** Ensure config has domains[]; migrate legacy `domain` string. */
  W.normalizeConfig = function normalizeConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return cfg;
    const domains =
      typeof W.getConfigDomains === "function"
        ? W.getConfigDomains(cfg)
        : Array.isArray(cfg.domains)
          ? cfg.domains
          : cfg.domain
            ? [cfg.domain]
            : [];
    return {
      ...cfg,
      domains,
      domain: domains[0] || "",
    };
  };

  W.resolveWatermarkText = function resolveWatermarkText(config, lang) {
    const locale = lang === "en" ? "en" : "zh";
    const name = (config.username || "").trim() || W.USERNAME_FALLBACK[locale];
    const raw = config.text || "";
    return raw.split("{username}").join(name);
  };
})(typeof globalThis !== "undefined" ? globalThis : self);
