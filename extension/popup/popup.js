(function () {
  const W = globalThis.Watermark;
  let lang = "zh";
  let configs = [];
  let editing = null; // config object being edited
  let liveSaveTimer = null;

  const els = {
    title: document.getElementById("title"),
    langBtn: document.getElementById("langBtn"),
    viewList: document.getElementById("viewList"),
    viewEdit: document.getElementById("viewEdit"),
    listTitle: document.getElementById("listTitle"),
    btnAdd: document.getElementById("btnAdd"),
    listEmpty: document.getElementById("listEmpty"),
    configList: document.getElementById("configList"),
    btnBack: document.getElementById("btnBack"),
    editTitle: document.getElementById("editTitle"),
    formError: document.getElementById("formError"),
    fieldDomain: document.getElementById("fieldDomain"),
    fieldUsername: document.getElementById("fieldUsername"),
    fieldText: document.getElementById("fieldText"),
    fieldColor: document.getElementById("fieldColor"),
    fieldOpacity: document.getElementById("fieldOpacity"),
    fieldFontSize: document.getElementById("fieldFontSize"),
    fieldDensity: document.getElementById("fieldDensity"),
    fieldEnabled: document.getElementById("fieldEnabled"),
    valOpacity: document.getElementById("valOpacity"),
    valFontSize: document.getElementById("valFontSize"),
    valDensity: document.getElementById("valDensity"),
    btnCancel: document.getElementById("btnCancel"),
    btnSave: document.getElementById("btnSave"),
    labelDomain: document.getElementById("labelDomain"),
    labelUsername: document.getElementById("labelUsername"),
    labelText: document.getElementById("labelText"),
    labelPresets: document.getElementById("labelPresets"),
    labelColor: document.getElementById("labelColor"),
    labelOpacity: document.getElementById("labelOpacity"),
    labelFontSize: document.getElementById("labelFontSize"),
    labelDensity: document.getElementById("labelDensity"),
    labelEnabled: document.getElementById("labelEnabled"),
    hintDomain: document.getElementById("hintDomain"),
    hintUsername: document.getElementById("hintUsername"),
    hintText: document.getElementById("hintText"),
    presetTest: document.getElementById("presetTest"),
    presetQa: document.getElementById("presetQa"),
    presetProd: document.getElementById("presetProd"),
    presetCn: document.getElementById("presetCn"),
  };

  function t(key) {
    return W.t(lang, key);
  }

  function applyI18n() {
    els.title.textContent = t("title");
    els.langBtn.textContent = t("langSwitch");
    els.listTitle.textContent = t("listTitle");
    els.btnAdd.textContent = t("add");
    els.listEmpty.textContent = t("empty");
    els.btnBack.textContent = t("back");
    els.editTitle.textContent = editing && editing._isNew ? t("add") : t("edit");
    els.labelDomain.textContent = t("domain");
    els.labelUsername.textContent = t("username");
    els.labelText.textContent = t("text");
    els.labelPresets.textContent = t("presets");
    els.labelColor.textContent = t("color");
    els.labelOpacity.textContent = t("opacity");
    els.labelFontSize.textContent = t("fontSize");
    els.labelDensity.textContent = t("density");
    els.labelEnabled.textContent = t("enabled");
    els.hintDomain.textContent = t("domainHint");
    els.hintUsername.textContent = t("usernameHint");
    els.hintText.textContent = t("textHint");
    els.btnCancel.textContent = t("cancel");
    els.btnSave.textContent = t("save");
    els.presetCn.querySelector("span").textContent = t("presetCn");
    els.presetTest.querySelector("span").textContent = t("presetTest");
    els.presetQa.querySelector("span").textContent = t("presetQa");
    els.presetProd.querySelector("span").textContent = t("presetProd");
  }

  function showList() {
    els.viewList.classList.remove("hidden");
    els.viewEdit.classList.add("hidden");
    editing = null;
    renderList();
  }

  function showEdit(config, isNew) {
    editing = { ...config, _isNew: !!isNew };
    els.viewList.classList.add("hidden");
    els.viewEdit.classList.remove("hidden");
    els.formError.classList.add("hidden");
    fillForm(editing);
    applyI18n();
    syncPresetActive();
  }

  function fillForm(cfg) {
    const domains = W.getConfigDomains(cfg);
    els.fieldDomain.value = W.formatDomains(domains);
    els.fieldUsername.value = cfg.username || "";
    els.fieldText.value = cfg.text || "";
    els.fieldColor.value = cfg.color || W.DEFAULT_COLOR;
    const opacityPct = Math.round((cfg.opacity != null ? cfg.opacity : W.DEFAULT_OPACITY) * 100);
    els.fieldOpacity.value = String(opacityPct);
    els.fieldFontSize.value = String(cfg.fontSize || W.DEFAULT_FONT_SIZE);
    els.fieldDensity.value = String(cfg.density || W.DEFAULT_DENSITY);
    els.fieldEnabled.checked = cfg.enabled !== false;
    syncSliderLabels();
  }

  function readForm() {
    const domains = W.parseDomainList(els.fieldDomain.value);
    return {
      id: editing.id,
      domains,
      domain: domains[0] || "",
      username: els.fieldUsername.value.trim(),
      text: els.fieldText.value.trim(),
      color: els.fieldColor.value,
      opacity: Number(els.fieldOpacity.value) / 100,
      fontSize: Number(els.fieldFontSize.value),
      density: Number(els.fieldDensity.value),
      enabled: els.fieldEnabled.checked,
      createdAt: editing.createdAt,
      updatedAt: Date.now(),
    };
  }

  function syncSliderLabels() {
    els.valOpacity.textContent = `${els.fieldOpacity.value}%`;
    els.valFontSize.textContent = `${els.fieldFontSize.value}px`;
    els.valDensity.textContent = els.fieldDensity.value;
  }

  function syncPresetActive() {
    const color = (els.fieldColor.value || "").toUpperCase();
    document.querySelectorAll(".preset").forEach((btn) => {
      const preset = W.ENV_PRESETS[btn.dataset.preset];
      btn.classList.toggle("active", preset && preset.color.toUpperCase() === color);
    });
  }

  function applyPreset(id) {
    const preset = W.ENV_PRESETS[id];
    if (!preset) return;
    els.fieldColor.value = preset.color;
    els.fieldText.value = lang === "en" ? preset.textEn : preset.textZh;
    syncPresetActive();
    scheduleLiveSave();
  }

  function validate(cfg) {
    const domainErr = W.validateDomainList(cfg.domains);
    if (domainErr === "empty") return t("domainRequired");
    if (domainErr === "invalid") return t("domainInvalid");
    if (!cfg.text) return t("textRequired");
    return null;
  }

  async function persist(cfg, { close } = {}) {
    const err = validate(cfg);
    if (err) {
      els.formError.textContent = err;
      els.formError.classList.remove("hidden");
      return false;
    }
    els.formError.classList.add("hidden");
    await W.storage.upsertConfig(cfg);
    await notifyTabs();
    const data = await W.storage.getAll();
    configs = data.configs;
    if (close) showList();
    else {
      editing = { ...cfg, _isNew: false };
      applyI18n();
    }
    return true;
  }

  function scheduleLiveSave() {
    if (!editing || editing._isNew) return;
    clearTimeout(liveSaveTimer);
    liveSaveTimer = setTimeout(async () => {
      const cfg = readForm();
      if (validate(cfg)) return;
      await W.storage.upsertConfig(cfg);
      await notifyTabs();
      const data = await W.storage.getAll();
      configs = data.configs;
    }, 200);
  }

  async function notifyTabs() {
    try {
      const tabs = await chrome.tabs.query({});
      await Promise.all(
        tabs.map((tab) =>
          chrome.tabs.sendMessage(tab.id, { type: "WATERMARK_REFRESH" }).catch(() => {})
        )
      );
    } catch (_) {
      /* ignore */
    }
  }

  function renderList() {
    els.configList.innerHTML = "";
    if (!configs.length) {
      els.listEmpty.classList.remove("hidden");
      return;
    }
    els.listEmpty.classList.add("hidden");
    for (const cfg of configs) {
      const li = document.createElement("li");
      li.className = "config-item";
      const preview = W.resolveWatermarkText(cfg, lang);
      const domains = W.getConfigDomains(cfg);
      const domainLabel =
        domains.length <= 2 ? domains.join(", ") : `${domains[0]}, ${domains[1]} +${domains.length - 2}`;
      li.innerHTML = `
        <div class="top">
          <div>
            <div class="domain"><i class="swatch" style="background:${cfg.color}"></i>${escapeHtml(domainLabel || "-")}</div>
            <div class="text">${escapeHtml(preview)}</div>
          </div>
          <label class="mini-switch">
            <input type="checkbox" data-toggle="${cfg.id}" ${cfg.enabled !== false ? "checked" : ""} />
            ${t("enabled")}
          </label>
        </div>
        <div class="ops">
          <button type="button" class="btn" data-edit="${cfg.id}">${t("edit")}</button>
          <button type="button" class="btn" data-copy="${cfg.id}">${t("copy")}</button>
          <button type="button" class="btn danger" data-del="${cfg.id}">${t("delete")}</button>
        </div>
      `;
      els.configList.appendChild(li);
    }
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  els.langBtn.addEventListener("click", async () => {
    lang = lang === "zh" ? "en" : "zh";
    await W.storage.setLang(lang);
    applyI18n();
    if (!els.viewEdit.classList.contains("hidden")) syncPresetActive();
    else renderList();
    await notifyTabs();
  });

  els.btnAdd.addEventListener("click", () => {
    showEdit(W.createEmptyConfig(), true);
  });

  els.btnBack.addEventListener("click", showList);
  els.btnCancel.addEventListener("click", showList);

  els.btnSave.addEventListener("click", async () => {
    const cfg = readForm();
    await persist(cfg, { close: true });
  });

  ["cn", "test", "qa", "prod"].forEach((id) => {
    document.querySelector(`[data-preset="${id}"]`).addEventListener("click", () => applyPreset(id));
  });

  [
    "fieldDomain",
    "fieldUsername",
    "fieldText",
    "fieldColor",
    "fieldOpacity",
    "fieldFontSize",
    "fieldDensity",
    "fieldEnabled",
  ].forEach((id) => {
    const el = document.getElementById(id);
    el.addEventListener("input", () => {
      syncSliderLabels();
      syncPresetActive();
      scheduleLiveSave();
    });
    el.addEventListener("change", () => {
      syncSliderLabels();
      syncPresetActive();
      scheduleLiveSave();
    });
  });

  els.configList.addEventListener("click", async (e) => {
    const editId = e.target.getAttribute("data-edit");
    const copyId = e.target.getAttribute("data-copy");
    const delId = e.target.getAttribute("data-del");
    if (editId) {
      const cfg = configs.find((c) => c.id === editId);
      if (cfg) showEdit(cfg, false);
      return;
    }
    if (copyId) {
      await W.storage.duplicateConfig(copyId);
      const data = await W.storage.getAll();
      configs = data.configs;
      renderList();
      await notifyTabs();
      return;
    }
    if (delId) {
      if (!confirm(t("deleteConfirm"))) return;
      await W.storage.deleteConfig(delId);
      const data = await W.storage.getAll();
      configs = data.configs;
      renderList();
      await notifyTabs();
    }
  });

  els.configList.addEventListener("change", async (e) => {
    const id = e.target.getAttribute("data-toggle");
    if (!id) return;
    const cfg = configs.find((c) => c.id === id);
    if (!cfg) return;
    cfg.enabled = e.target.checked;
    cfg.updatedAt = Date.now();
    await W.storage.upsertConfig(cfg);
    await notifyTabs();
  });

  async function init() {
    const data = await W.storage.getAll();
    configs = data.configs;
    lang = data.lang;
    applyI18n();
    showList();
  }

  init();
})();
