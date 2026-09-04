(() => {
  const AUTH_SESSION_KEY = "qr_admin_session_v2";
  const LEGACY_TOKEN_KEY = "qr_admin_token";

  function readStoredAuthSession() {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      localStorage.removeItem(AUTH_SESSION_KEY);
      return null;
    }
  }

  const storedAuthSession = readStoredAuthSession();

  const state = {
    token: storedAuthSession?.access_token || localStorage.getItem(LEGACY_TOKEN_KEY) || "",
    refreshToken: storedAuthSession?.refresh_token || "",
    expiresAt: Number(storedAuthSession?.expires_at_ms || 0),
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
    deletePasswordModal: document.getElementById("delete-password-modal"),
    deletePasswordForm: document.getElementById("delete-password-form"),
    deletePasswordDescription: document.getElementById("delete-password-description"),
    deletePasswordInput: document.getElementById("delete-password-input"),
    deletePasswordFeedback: document.getElementById("delete-password-feedback"),
    deletePasswordCancel: document.getElementById("delete-password-cancel"),
    deletePasswordConfirm: document.getElementById("delete-password-confirm"),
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

  function saveAuthSession(data) {
    const expiresAtMs = data.expires_at
      ? Number(data.expires_at) * 1000
      : Date.now() + Number(data.expires_in || 3600) * 1000;

    state.token = data.access_token || "";
    state.refreshToken = data.refresh_token || state.refreshToken || "";
    state.expiresAt = Number.isFinite(expiresAtMs) ? expiresAtMs : 0;

    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({
      access_token: state.token,
      refresh_token: state.refreshToken,
      expires_at_ms: state.expiresAt
    }));
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }

  function clearAuthSession() {
    state.token = "";
    state.refreshToken = "";
    state.expiresAt = 0;
    localStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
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

    saveAuthSession(data);
  }

  async function refreshAuthSession() {
    if (!state.refreshToken) {
      throw new Error("Sessão expirada. Entre novamente.");
    }

    const config = QRUtils.getConfig();
    const response = await fetch(
      `${config.supabaseUrl}/auth/v1/token?grant_type=refresh_token`,
      {
        method: "POST",
        headers: {
          apikey: config.supabaseAnonKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ refresh_token: state.refreshToken })
      }
    );

    const data = await response.json();
    if (!response.ok || !data.access_token) {
      clearAuthSession();
      throw new Error(data.error_description || data.msg || "Sessão expirada. Entre novamente.");
    }

    saveAuthSession(data);
    return state.token;
  }

  async function ensureAccessToken() {
    const renewBeforeMs = 90 * 1000;
    const tokenIsFresh = state.token && (!state.expiresAt || state.expiresAt > Date.now() + renewBeforeMs);

    if (tokenIsFresh) return state.token;
    if (state.refreshToken) return refreshAuthSession();
    if (state.token) return state.token;

    throw new Error("Sessão expirada. Entre novamente.");
  }

  async function validateToken() {
    if (!state.token && !state.refreshToken) return false;
    const config = QRUtils.getConfig();

    try {
      await ensureAccessToken();

      let response = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${state.token}`
        }
      });

      if (!response.ok && state.refreshToken) {
        await refreshAuthSession();
        response = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
          headers: {
            apikey: config.supabaseAnonKey,
            Authorization: `Bearer ${state.token}`
          }
        });
      }

      if (!response.ok) {
        clearAuthSession();
        return false;
      }

      return true;
    } catch {
      clearAuthSession();
      return false;
    }
  }

  async function authenticatedRequest(path, options = {}, retry = true) {
    await ensureAccessToken();

    try {
      return await QRUtils.supabaseRequest(path, {
        ...options,
        token: state.token
      });
    } catch (error) {
      if (retry && error.status === 401 && state.refreshToken) {
        await refreshAuthSession();
        return authenticatedRequest(path, options, false);
      }
      throw error;
    }
  }

  async function loadRecords() {
    if (QRUtils.isDemoMode()) {
      state.records = QRUtils.getDemoRecords();
    } else {
      const result = await authenticatedRequest(
        "/rest/v1/qr_links?select=*&order=created_at.asc"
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
      const result = await authenticatedRequest("/rest/v1/qr_links", {
        method: "POST",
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

    const result = await authenticatedRequest(
      `/rest/v1/qr_links?id=eq.${id}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(payload)
      }
    );

    if (!Array.isArray(result.data) || result.data.length === 0) {
      throw new Error("O Supabase não retornou o registro atualizado.");
    }

    return result.data[0];
  }

  function openDeletePasswordModal() {
    if (!state.current) return;

    el.deletePasswordDescription.textContent =
      `Para excluir "${state.current.label}", digite a senha de exclusão.`;
    el.deletePasswordInput.value = "";
    setFeedback(el.deletePasswordFeedback, "");
    el.deletePasswordConfirm.disabled = false;
    el.deletePasswordCancel.disabled = false;
    el.deletePasswordModal.classList.remove("hidden");
    el.deletePasswordModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    setTimeout(() => el.deletePasswordInput.focus(), 0);
  }

  function closeDeletePasswordModal() {
    el.deletePasswordInput.value = "";
    setFeedback(el.deletePasswordFeedback, "");
    el.deletePasswordModal.classList.add("hidden");
    el.deletePasswordModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  async function requestDeleteCurrentRecord() {
    if (!state.current) return;

    if (QRUtils.isDemoMode()) {
      throw new Error("A exclusão protegida por senha requer o Supabase configurado.");
    }

    const confirmed = window.confirm(
      `Excluir o QR "${state.current.label}"?\n\nO QR impresso deixará de funcionar.`
    );
    if (!confirmed) return;

    openDeletePasswordModal();
  }

  async function deleteCurrentRecordWithPassword(password) {
    if (!state.current) return;

    const currentId = state.current.id;
    const deletedLabel = state.current.label;

    const result = await authenticatedRequest(
      "/rest/v1/rpc/delete_qr_with_password",
      {
        method: "POST",
        body: JSON.stringify({
          p_qr_id: currentId,
          p_password: password
        })
      }
    );

    if (result.data !== true) {
      throw new Error("Não foi possível confirmar a exclusão.");
    }

    closeDeletePasswordModal();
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
    state.qr = null;

    if (!QRUtils.isValidHttpUrl(url)) {
      if (window.location.protocol === "file:") {
        el.qrCode.innerHTML = '<p class="qr-placeholder">Abra o painel pelo arquivo ABRIR_LOCALMENTE.bat para gerar a imagem do QR.</p>';
        setFeedback(
          el.qrFeedback,
          "O index.html foi aberto diretamente pelo Windows (file://). Execute ABRIR_LOCALMENTE.bat e use o endereço http://127.0.0.1:8765/.",
          "error"
        );
      } else {
        el.qrCode.innerHTML = '<p class="qr-placeholder">Preencha um identificador válido para gerar a imagem.</p>';
        setFeedback(el.qrFeedback, "");
      }
      return;
    }

    if (typeof QRCode !== "function") {
      el.qrCode.innerHTML = '<p class="qr-placeholder">A biblioteca de QR não foi carregada.</p>';
      setFeedback(el.qrFeedback, "Não foi possível gerar a imagem.", "error");
      return;
    }

    try {
      state.qr = new QRCode(el.qrCode, {
        text: url,
        width: 256,
        height: 256,
        correctLevel: QRCode.CorrectLevel.H
      });

      const rendered = el.qrCode.querySelector("svg, canvas, img");
      if (!rendered) {
        throw new Error("A biblioteca não retornou uma imagem.");
      }

      const isLocalServer = ["127.0.0.1", "localhost"].includes(window.location.hostname);
      const successMessage = isLocalServer
        ? "Imagem gerada para teste local. Não imprima este QR: publique o site e gere a imagem pelo endereço do GitHub Pages para o QR funcionar em outros aparelhos."
        : (state.mode === "create"
          ? "Prévia do endereço. Salve o novo QR antes de imprimir."
          : "Imagem atualizada. O QR permanece igual enquanto este endereço não mudar.");

      setFeedback(
        el.qrFeedback,
        successMessage,
        isLocalServer ? "" : (state.mode === "create" ? "" : "success")
      );
    } catch (error) {
      console.error("Falha ao gerar QR:", error);
      state.qr = null;
      el.qrCode.innerHTML = '<p class="qr-placeholder">Falha ao montar a imagem do QR. Clique em Atualizar imagem.</p>';
      setFeedback(el.qrFeedback, `Não foi possível gerar o QR: ${error.message}`, "error");
    }
  }

  function downloadQr() {
    if (state.mode === "create") {
      setFeedback(el.qrFeedback, "Salve o novo QR antes de baixar o PNG.", "error");
      return;
    }

    try {
      let dataUrl = "";

      if (state.qr && typeof state.qr.toDataURL === "function") {
        dataUrl = state.qr.toDataURL();
      }

      if (!dataUrl) {
        const canvas = el.qrCode.querySelector("canvas");
        const image = el.qrCode.querySelector("img");
        dataUrl = canvas ? canvas.toDataURL("image/png") : image?.src || "";
      }

      if (!dataUrl) {
        throw new Error("Atualize a imagem antes de baixar.");
      }

      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `qr-dinamico-${state.current.slug}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setFeedback(el.qrFeedback, "PNG do QR preparado para download.", "success");
    } catch (error) {
      console.error(error);
      setFeedback(el.qrFeedback, error.message || "Não foi possível baixar o PNG.", "error");
    }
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
    clearAuthSession();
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
    requestDeleteCurrentRecord().catch((error) => {
      console.error(error);
      setFeedback(el.formFeedback, error.message, "error");
    });
  });

  el.deletePasswordCancel.addEventListener("click", closeDeletePasswordModal);

  el.deletePasswordModal.addEventListener("click", (event) => {
    if (event.target === el.deletePasswordModal) {
      closeDeletePasswordModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !el.deletePasswordModal.classList.contains("hidden")) {
      closeDeletePasswordModal();
    }
  });

  el.deletePasswordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = el.deletePasswordInput.value;

    if (!password) {
      setFeedback(el.deletePasswordFeedback, "Digite a senha de exclusão.", "error");
      el.deletePasswordInput.focus();
      return;
    }

    el.deletePasswordConfirm.disabled = true;
    el.deletePasswordCancel.disabled = true;
    setFeedback(el.deletePasswordFeedback, "Verificando senha...");

    try {
      await deleteCurrentRecordWithPassword(password);
    } catch (error) {
      console.error(error);
      const message = /senha de exclus[aã]o incorreta/i.test(error.message)
        ? "Senha de exclusão incorreta."
        : error.message;
      setFeedback(el.deletePasswordFeedback, message, "error");
      el.deletePasswordInput.select();
    } finally {
      el.deletePasswordConfirm.disabled = false;
      el.deletePasswordCancel.disabled = false;
    }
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
