(() => {
  const state = {
    token: localStorage.getItem("qr_admin_token") || "",
    records: [],
    current: null,
    mode: "edit",
    qr: null,
    slugTouched: false
  };

  const el = {
    modeBanner: document.getElementById("mode-banner"),
    loginSection: document.getElementById("login-section"),
    dashboardSection: document.getElementById("dashboard-section"),
    loginForm: document.getElementById("login-form"),
    loginEmail: document.getElementById("login-email"),
    loginPassword: document.getElementById("login-password"),
    loginFeedback: document.getElementById("login-feedback"),
    logoutButton: document.getElementById("logout-button"),
    newQrButton: document.getElementById("new-qr-button"),
    reloadListButton: document.getElementById("reload-list-button"),
    qrSearch: document.getElementById("qr-search"),
    qrList: document.getElementById("qr-list"),
    totalQrs: document.getElementById("total-qrs"),
    activeQrs: document.getElementById("active-qrs"),
    inactiveQrs: document.getElementById("inactive-qrs"),
    editorTitle: document.getElementById("editor-title"),
    qrForm: document.getElementById("qr-form"),
    label: document.getElementById("label"),
    slug: document.getElementById("slug"),
    slugHelp: document.getElementById("slug-help"),
    destinationType: document.getElementById("destination-type"),
    phone: document.getElementById("phone"),
    message: document.getElementById("message"),
    customUrl: document.getElementById("custom-url"),
    active: document.getElementById("active"),
    whatsappFields: document.getElementById("whatsapp-fields"),
    urlFields: document.getElementById("url-fields"),
    formFeedback: document.getElementById("form-feedback"),
    saveStatus: document.getElementById("save-status"),
    saveButton: document.getElementById("save-button"),
    cancelCreateButton: document.getElementById("cancel-create-button"),
    deleteButton: document.getElementById("delete-button"),
    publicUrl: document.getElementById("public-url"),
    previewSlug: document.getElementById("preview-slug"),
    qrCode: document.getElementById("qr-code"),
    refreshQr: document.getElementById("refresh-qr"),
    downloadQr: document.getElementById("download-qr"),
    copyLink: document.getElementById("copy-link"),
    openLink: document.getElementById("open-link"),
    qrFeedback: document.getElementById("qr-feedback")
  };

  function setFeedback(target, text, type = "") {
    target.textContent = text;
    target.classList.remove("error", "success");
    if (type) target.classList.add(type);
  }

  function setSavedStatus(saved) {
    el.saveStatus.textContent = saved ? "Salvo" : "Não salvo";
    el.saveStatus.classList.toggle("saved", saved);
  }

  function setDashboardVisible(visible) {
    el.loginSection.classList.toggle("hidden", visible);
    el.dashboardSection.classList.toggle("hidden", !visible);
    el.newQrButton.classList.toggle("hidden", !visible);
    el.logoutButton.classList.toggle("hidden", !visible || QRUtils.isDemoMode());
  }

  function toggleDestinationFields(markDirty = true) {
    const isWhatsApp = el.destinationType.value === "whatsapp";
    el.whatsappFields.classList.toggle("hidden", !isWhatsApp);
    el.urlFields.classList.toggle("hidden", isWhatsApp);
    el.phone.required = isWhatsApp;
    el.customUrl.required = !isWhatsApp;
    if (markDirty) setSavedStatus(false);
  }

  function updateOverview() {
    const active = state.records.filter((record) => record.active).length;
    el.totalQrs.textContent = String(state.records.length);
    el.activeQrs.textContent = String(active);
    el.inactiveQrs.textContent = String(state.records.length - active);
  }

  function renderList() {
    const query = el.qrSearch.value.trim().toLowerCase();
    const filtered = state.records.filter((record) => {
      return (
        record.label.toLowerCase().includes(query) ||
        record.slug.toLowerCase().includes(query)
      );
    });

    if (filtered.length === 0) {
      el.qrList.innerHTML = '<div class="empty-list">Nenhum QR encontrado.</div>';
      return;
    }

    el.qrList.innerHTML = filtered.map((record) => {
      const selected = state.current && state.current.id === record.id;
      const typeText = record.destination_type === "whatsapp" ? "WhatsApp" : "Link";
      const statusText = record.active ? "Ativo" : "Desativado";

      return `
        <button class="qr-list-item ${selected ? "selected" : ""}" type="button" data-record-id="${escapeHtml(record.id)}">
          <span class="qr-list-item-header">
            <strong>${escapeHtml(record.label)}</strong>
            <span class="status-chip ${record.active ? "active" : "inactive"}">${statusText}</span>
          </span>
          <small>${escapeHtml(record.slug)}</small>
          <span class="list-meta">
            <span class="type-chip">${typeText}</span>
            <span class="type-chip">Atualizado: ${escapeHtml(QRUtils.formatDate(record.updated_at))}</span>
          </span>
        </button>
      `;
    }).join("");
  }

  function updateBrowserSlug(slug) {
    const url = new URL(window.location.href);
    url.searchParams.delete("slug");

    if (slug) {
      url.searchParams.set("edit", slug);
    } else {
      url.searchParams.delete("edit");
    }

    history.replaceState(null, "", url);
  }

  function currentPreviewSlug() {
    const value = state.mode === "create"
      ? QRUtils.slugify(el.slug.value)
      : state.current?.slug;

    return value || "novo-qr";
  }

  function updatePreview() {
    const slug = currentPreviewSlug();
    el.previewSlug.textContent = slug;
    el.publicUrl.value = QRUtils.buildPublicRedirectUrl(slug);
    renderQr();
  }

  function fillForm(record) {
    state.mode = "edit";
    state.current = record;
    state.slugTouched = true;

    el.editorTitle.textContent = "Editar QR";
    el.label.value = record.label || "";
    el.slug.value = record.slug || "";
    el.slug.disabled = true;
    el.slugHelp.textContent =
      "O identificador fica bloqueado depois da criação para não inutilizar um QR já impresso.";
    el.destinationType.value = record.destination_type || "whatsapp";
    el.phone.value = record.phone || "";
    el.message.value = record.message || "";
    el.customUrl.value = record.custom_url || "";
    el.active.checked = record.active !== false;
    el.cancelCreateButton.classList.add("hidden");
    el.deleteButton.classList.remove("hidden");
    el.saveButton.textContent = "Salvar alterações";

    toggleDestinationFields(false);
    setSavedStatus(true);
    setFeedback(el.formFeedback, "");
    updateBrowserSlug(record.slug);
    updatePreview();
    renderList();
  }

  function startCreate() {
    state.mode = "create";
    state.current = null;
    state.slugTouched = false;

    el.editorTitle.textContent = "Criar novo QR";
    el.qrForm.reset();
    el.label.value = "";
    el.slug.value = "";
    el.slug.disabled = false;
    el.slugHelp.textContent =
      "Escolha com cuidado: depois de criar, o identificador ficará bloqueado para proteger o QR impresso.";
    el.destinationType.value = "whatsapp";
    el.phone.value = "11947406124";
    el.message.value = "";
    el.customUrl.value = "";
    el.active.checked = true;
    el.cancelCreateButton.classList.toggle("hidden", state.records.length === 0);
    el.deleteButton.classList.add("hidden");
    el.saveButton.textContent = "Criar QR";

    toggleDestinationFields(false);
    setSavedStatus(false);
    setFeedback(el.formFeedback, "");
    updateBrowserSlug("");
    renderList();
    updatePreview();
    el.label.focus();
  }

  function collectFormData() {
    const type = el.destinationType.value;
    const slug = state.mode === "create"
      ? QRUtils.slugify(el.slug.value)
      : state.current.slug;

    if (!QRUtils.isValidSlug(slug)) {
      throw new Error("Use um identificador com 3 a 60 caracteres: letras minúsculas, números e hífen.");
    }

    const record = {
      slug,
      label: el.label.value.trim() || "QR sem nome",
      destination_type: type,
      phone: type === "whatsapp" ? QRUtils.normalizePhone(el.phone.value) : null,
      message: type === "whatsapp" ? el.message.value.trim() : null,
      custom_url: type === "url" ? el.customUrl.value.trim() : null,
      active: el.active.checked
    };

    if (type === "whatsapp" && (record.phone.length < 12 || record.phone.length > 15)) {
      throw new Error("Informe um número de WhatsApp válido com DDD.");
    }

    if (type === "url" && !QRUtils.isValidHttpUrl(record.custom_url)) {
      throw new Error("Informe um link válido começando com http:// ou https://.");
    }

    return record;
  }

  async function login(email, password) {
    const config = QRUtils.getConfig();
    const response = await fetch(
      `${config.supabaseUrl}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: config.supabaseAnonKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error_description || data.msg || "Não foi possível entrar.");
    }

    state.token = data.access_token;
    localStorage.setItem("qr_admin_token", state.token);
  }

  async function validateToken() {
    if (!state.token) return false;
    const config = QRUtils.getConfig();

    const response = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${state.token}`
      }
    });

    if (!response.ok) {
      localStorage.removeItem("qr_admin_token");
      state.token = "";
      return false;
    }

    return true;
  }

  async function loadRecords() {
    if (QRUtils.isDemoMode()) {
      state.records = QRUtils.getDemoRecords();
    } else {
      const result = await QRUtils.supabaseRequest(
        "/rest/v1/qr_links?select=*&order=created_at.asc",
        { token: state.token }
      );
      state.records = Array.isArray(result.data) ? result.data : [];
    }

    updateOverview();
    renderList();
    return state.records;
  }

  async function createRecord(record) {
    if (QRUtils.isDemoMode()) {
      const exists = QRUtils.getDemoRecords().some((item) => item.slug === record.slug);
      if (exists) throw new Error("Já existe um QR com esse identificador.");
      return QRUtils.saveDemoRecord(record);
    }

    try {
      const result = await QRUtils.supabaseRequest("/rest/v1/qr_links", {
        method: "POST",
        token: state.token,
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(record)
      });

      if (!Array.isArray(result.data) || result.data.length === 0) {
        throw new Error("O Supabase não retornou o novo registro.");
      }
      return result.data[0];
    } catch (error) {
      if (/duplicate|unique|qr_links_slug_key/i.test(error.message)) {
        throw new Error("Já existe um QR com esse identificador.");
      }
      throw error;
    }
  }

  async function updateRecord(record) {
    if (QRUtils.isDemoMode()) {
      return QRUtils.saveDemoRecord({
        ...state.current,
        ...record,
        slug: state.current.slug
      });
    }

    const id = encodeURIComponent(state.current.id);
    const payload = { ...record };
    delete payload.slug;

    const result = await QRUtils.supabaseRequest(
      `/rest/v1/qr_links?id=eq.${id}`,
      {
        method: "PATCH",
        token: state.token,
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(payload)
      }
    );

    if (!Array.isArray(result.data) || result.data.length === 0) {
      throw new Error("O Supabase não retornou o registro atualizado.");
    }

    return result.data[0];
  }

  async function deleteCurrentRecord() {
    if (!state.current) return;

    const confirmed = window.confirm(
      `Excluir o QR "${state.current.label}"?\n\nO QR impresso deixará de funcionar.`
    );
    if (!confirmed) return;

    if (QRUtils.isDemoMode()) {
      QRUtils.deleteDemoRecord(state.current.id);
    } else {
      const id = encodeURIComponent(state.current.id);
      await QRUtils.supabaseRequest(`/rest/v1/qr_links?id=eq.${id}`, {
        method: "DELETE",
        token: state.token,
        headers: { Prefer: "return=minimal" }
      });
    }

    const deletedLabel = state.current.label;
    state.current = null;
    await loadRecords();

    if (state.records.length > 0) {
      selectRecord(state.records[0].id);
      setFeedback(el.formFeedback, `QR "${deletedLabel}" excluído.`, "success");
    } else {
      startCreate();
      setFeedback(el.formFeedback, `QR "${deletedLabel}" excluído. Crie um novo QR.`, "success");
    }
  }

  function selectRecord(id) {
    const record = state.records.find((item) => item.id === id);
    if (record) fillForm(record);
  }

  function renderQr() {
    const url = el.publicUrl.value.trim();
    el.qrCode.innerHTML = "";

    if (!QRUtils.isValidHttpUrl(url)) {
      el.qrCode.innerHTML = '<p class="qr-placeholder">Preencha um identificador válido para gerar a imagem.</p>';
      setFeedback(el.qrFeedback, "");
      return;
    }

    if (typeof QRCode !== "function") {
      el.qrCode.innerHTML = '<p class="qr-placeholder">A biblioteca de QR não foi carregada.</p>';
      setFeedback(el.qrFeedback, "Não foi possível gerar a imagem.", "error");
      return;
    }

    state.qr = new QRCode(el.qrCode, {
      text: url,
      width: 256,
      height: 256,
      correctLevel: QRCode.CorrectLevel.H
    });

    setFeedback(
      el.qrFeedback,
      state.mode === "create"
        ? "Prévia do endereço. Salve o novo QR antes de imprimir."
        : "Imagem atualizada. O QR permanece igual enquanto este endereço não mudar.",
      state.mode === "create" ? "" : "success"
    );
  }

  function downloadQr() {
    if (state.mode === "create") {
      setFeedback(el.qrFeedback, "Salve o novo QR antes de baixar o PNG.", "error");
      return;
    }

    const canvas = el.qrCode.querySelector("canvas");
    const image = el.qrCode.querySelector("img");
    const dataUrl = canvas
      ? canvas.toDataURL("image/png")
      : image?.src || "";

    if (!dataUrl) {
      setFeedback(el.qrFeedback, "Atualize a imagem antes de baixar.", "error");
      return;
    }

    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `qr-dinamico-${state.current.slug}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function copyPublicUrl() {
    const value = el.publicUrl.value;
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(el.qrFeedback, "Endereço copiado.", "success");
    } catch {
      el.publicUrl.select();
      document.execCommand("copy");
      setFeedback(el.qrFeedback, "Endereço copiado.", "success");
    }
  }

  function openPublicUrl() {
    if (state.mode === "create") {
      setFeedback(el.qrFeedback, "Salve o novo QR antes de testá-lo.", "error");
      return;
    }
    window.open(el.publicUrl.value, "_blank", "noopener");
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  async function enterDashboard() {
    setDashboardVisible(true);
    await loadRecords();

    const requestedSlug = new URL(window.location.href).searchParams.get("edit");
    const preferred =
      state.records.find((record) => record.slug === requestedSlug) ||
      state.records.find((record) => record.slug === QRUtils.getConfig().slug) ||
      state.records[0];

    if (preferred) {
      fillForm(preferred);
    } else {
      startCreate();
    }
  }

  el.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setFeedback(el.loginFeedback, "Entrando...");

    try {
      await login(el.loginEmail.value.trim(), el.loginPassword.value);
      el.loginPassword.value = "";
      await enterDashboard();
      setFeedback(el.loginFeedback, "");
    } catch (error) {
      console.error(error);
      setFeedback(el.loginFeedback, error.message, "error");
    }
  });

  el.logoutButton.addEventListener("click", () => {
    localStorage.removeItem("qr_admin_token");
    state.token = "";
    state.records = [];
    state.current = null;
    setDashboardVisible(false);
  });

  el.newQrButton.addEventListener("click", startCreate);
  el.cancelCreateButton.addEventListener("click", () => {
    if (state.records[0]) selectRecord(state.records[0].id);
  });

  el.reloadListButton.addEventListener("click", async () => {
    const currentId = state.current?.id;
    try {
      await loadRecords();
      if (currentId && state.records.some((record) => record.id === currentId)) {
        selectRecord(currentId);
      } else if (state.records[0]) {
        selectRecord(state.records[0].id);
      } else {
        startCreate();
      }
    } catch (error) {
      setFeedback(el.formFeedback, error.message, "error");
    }
  });

  el.qrSearch.addEventListener("input", renderList);
  el.qrList.addEventListener("click", (event) => {
    const item = event.target.closest("[data-record-id]");
    if (item) selectRecord(item.dataset.recordId);
  });

  el.destinationType.addEventListener("change", () => toggleDestinationFields(true));
  el.qrForm.addEventListener("input", () => setSavedStatus(false));

  el.label.addEventListener("input", () => {
    if (state.mode === "create" && !state.slugTouched) {
      el.slug.value = QRUtils.slugify(el.label.value);
      updatePreview();
    }
  });

  el.slug.addEventListener("input", () => {
    state.slugTouched = true;
    updatePreview();
  });

  el.slug.addEventListener("blur", () => {
    if (state.mode === "create") {
      el.slug.value = QRUtils.slugify(el.slug.value);
      updatePreview();
    }
  });

  el.qrForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setFeedback(
      el.formFeedback,
      state.mode === "create" ? "Criando QR..." : "Salvando alterações..."
    );

    try {
      const wasCreate = state.mode === "create";
      const payload = collectFormData();
      const saved = wasCreate
        ? await createRecord(payload)
        : await updateRecord(payload);

      await loadRecords();
      selectRecord(saved.id);
      setFeedback(
        el.formFeedback,
        wasCreate
          ? "QR criado com sucesso."
          : "Alterações salvas com sucesso.",
        "success"
      );
    } catch (error) {
      console.error(error);
      setFeedback(el.formFeedback, error.message, "error");
    }
  });

  el.deleteButton.addEventListener("click", () => {
    deleteCurrentRecord().catch((error) => {
      console.error(error);
      setFeedback(el.formFeedback, error.message, "error");
    });
  });

  el.refreshQr.addEventListener("click", updatePreview);
  el.downloadQr.addEventListener("click", downloadQr);
  el.copyLink.addEventListener("click", copyPublicUrl);
  el.openLink.addEventListener("click", openPublicUrl);

  async function init() {
    if (QRUtils.isDemoMode()) {
      el.modeBanner.textContent =
        "Modo demonstração local ativo. Os vários QRs ficam somente neste navegador. Configure o Supabase e publique para uso definitivo.";
      el.modeBanner.classList.remove("hidden");
      await enterDashboard();
      return;
    }

    const valid = await validateToken();
    if (valid) {
      await enterDashboard();
    } else {
      setDashboardVisible(false);
    }
  }

  init().catch((error) => {
    console.error(error);
    setFeedback(el.loginFeedback, error.message, "error");
    setDashboardVisible(false);
  });
})();
