(function (global) {
  const W = (global.Watermark = global.Watermark || {});
  const STORAGE_KEYS = { configs: "configs", lang: "lang" };

  function storageArea() {
    return global.chrome && chrome.storage && chrome.storage.local;
  }

  function getAll() {
    const area = storageArea();
    if (!area) {
      return Promise.resolve({ configs: [], lang: W.DEFAULT_LANG || "zh" });
    }
    return new Promise((resolve) => {
      area.get([STORAGE_KEYS.configs, STORAGE_KEYS.lang], (data) => {
        const configs = (Array.isArray(data.configs) ? data.configs : []).map((c) =>
          W.normalizeConfig ? W.normalizeConfig(c) : c
        );
        resolve({
          configs,
          lang: data.lang === "en" ? "en" : "zh",
        });
      });
    });
  }

  function setConfigs(configs) {
    const area = storageArea();
    if (!area) return Promise.resolve();
    const normalized = (configs || []).map((c) =>
      W.normalizeConfig ? W.normalizeConfig(c) : c
    );
    return new Promise((resolve) => {
      area.set({ [STORAGE_KEYS.configs]: normalized }, resolve);
    });
  }

  function setLang(lang) {
    const area = storageArea();
    if (!area) return Promise.resolve();
    return new Promise((resolve) => {
      area.set({ [STORAGE_KEYS.lang]: lang === "en" ? "en" : "zh" }, resolve);
    });
  }

  async function upsertConfig(config) {
    const { configs } = await getAll();
    const now = Date.now();
    const next = W.normalizeConfig
      ? W.normalizeConfig({ ...config, updatedAt: now })
      : { ...config, updatedAt: now };
    const idx = configs.findIndex((c) => c.id === next.id);
    if (idx >= 0) configs[idx] = next;
    else {
      next.createdAt = next.createdAt || now;
      configs.push(next);
    }
    await setConfigs(configs);
    return next;
  }

  async function deleteConfig(id) {
    const { configs } = await getAll();
    await setConfigs(configs.filter((c) => c.id !== id));
  }

  async function duplicateConfig(id) {
    const { configs } = await getAll();
    const src = configs.find((c) => c.id === id);
    if (!src) return null;
    const now = Date.now();
    const domains = W.getConfigDomains ? W.getConfigDomains(src) : src.domains || [];
    const copy = W.normalizeConfig({
      ...src,
      id: `cfg_${now}_${Math.random().toString(36).slice(2, 8)}`,
      domains: [...domains],
      domain: domains[0] || "",
      createdAt: now,
      updatedAt: now,
    });
    configs.push(copy);
    await setConfigs(configs);
    return copy;
  }

  W.storage = {
    getAll,
    setConfigs,
    setLang,
    upsertConfig,
    deleteConfig,
    duplicateConfig,
    KEYS: STORAGE_KEYS,
  };
})(typeof globalThis !== "undefined" ? globalThis : self);
