window.QRUtils = (() => {
  const DEMO_RECORDS_KEY = "qr_demo_records";
  const LEGACY_DEMO_RECORD_KEY = "qr_demo_record";

  function getConfig() {
    return window.APP_CONFIG || {};
  }

  function isDemoMode() {
    const config = getConfig();
    const missingConfig =
      !config.supabaseUrl ||
      !config.supabaseAnonKey ||
      config.supabaseUrl.includes("COLE_AQUI") ||
      config.supabaseAnonKey.includes("COLE_AQUI");

    return Boolean(config.demoLocal || missingConfig);
  }

  function getSlug() {
    const url = new URL(window.location.href);
    return url.searchParams.get("slug") || getConfig().slug || "principal";
  }

  function slugify(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-{2,}/g, "-")
      .slice(0, 60);
  }

  function isValidSlug(value) {
    return /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(String(value || ""));
  }

  function normalizePhone(value) {
    let digits = String(value || "").replace(/\D/g, "");

    if (digits.startsWith("00")) {
      digits = digits.slice(2);
    }

    if (digits.length === 10 || digits.length === 11) {
      digits = `55${digits}`;
    }

    return digits;
  }

  function isValidHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  }

  function buildDestination(record) {
    if (!record || record.active === false) {
      throw new Error("Este QR está desativado.");
    }

    if (record.destination_type === "url") {
      if (!isValidHttpUrl(record.custom_url)) {
        throw new Error("O link de destino não está configurado corretamente.");
      }
      return record.custom_url;
    }

    const phone = normalizePhone(record.phone);
    if (phone.length < 12 || phone.length > 15) {
      throw new Error("O número do WhatsApp não está configurado corretamente.");
    }

    const base = `https://wa.me/${phone}`;
    const message = String(record.message || "").trim();
    return message ? `${base}?text=${encodeURIComponent(message)}` : base;
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "medium"
    }).format(date);
  }

  function buildPublicRedirectUrl(slug, currentUrl = window.location.href) {
    const baseUrl = new URL("qr.html", currentUrl);
    baseUrl.search = "";
    baseUrl.searchParams.set("slug", slug || getSlug());
    return baseUrl.href;
  }

  function getPublicRedirectUrl() {
    return buildPublicRedirectUrl(getSlug());
  }

  function getDefaultDemoRecord() {
    return {
      id: "demo-principal",
      slug: "principal",
      label: "WhatsApp principal",
      destination_type: "whatsapp",
      phone: "5511947406124",
      message: "",
      custom_url: null,
      active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }

  function getDemoRecords() {
    let records = [];

    try {
      records = JSON.parse(localStorage.getItem(DEMO_RECORDS_KEY) || "[]");
    } catch {
      localStorage.removeItem(DEMO_RECORDS_KEY);
    }

    if (!Array.isArray(records) || records.length === 0) {
      try {
        const legacy = JSON.parse(localStorage.getItem(LEGACY_DEMO_RECORD_KEY) || "null");
        if (legacy && typeof legacy === "object") {
          records = [{ ...getDefaultDemoRecord(), ...legacy }];
          localStorage.removeItem(LEGACY_DEMO_RECORD_KEY);
        }
      } catch {
        localStorage.removeItem(LEGACY_DEMO_RECORD_KEY);
      }
    }

    if (records.length === 0) {
      records = [getDefaultDemoRecord()];
    }

    localStorage.setItem(DEMO_RECORDS_KEY, JSON.stringify(records));
    return records;
  }

  function getDemoRecord(slug = getSlug()) {
    return getDemoRecords().find((record) => record.slug === slug) || null;
  }

  function saveDemoRecord(record) {
    const records = getDemoRecords();
    const now = new Date().toISOString();
    const normalized = {
      ...record,
      id: record.id || (
        crypto.randomUUID ? crypto.randomUUID() : `demo-${Date.now()}`
      ),
      created_at: record.created_at || now,
      updated_at: now
    };

    const index = records.findIndex((item) => item.id === normalized.id);
    if (index >= 0) {
      records[index] = normalized;
    } else {
      records.push(normalized);
    }

    localStorage.setItem(DEMO_RECORDS_KEY, JSON.stringify(records));
    return normalized;
  }

  function deleteDemoRecord(id) {
    const records = getDemoRecords().filter((record) => record.id !== id);
    localStorage.setItem(DEMO_RECORDS_KEY, JSON.stringify(records));
  }


  async function supabaseRequest(path, options = {}) {
    const config = getConfig();
    const token = options.token || config.supabaseAnonKey;
    const headers = {
      apikey: config.supabaseAnonKey,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers
    };

    const response = await fetch(`${config.supabaseUrl}${path}`, {
      ...options,
      headers
    });

    if (!response.ok) {
      let details = "";
      try {
        const body = await response.json();
        details =
          body.message ||
          body.error_description ||
          body.hint ||
          body.details ||
          JSON.stringify(body);
      } catch {
        details = await response.text();
      }
      const error = new Error(details || `Erro HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }

    if (response.status === 204) {
      return { data: null, response };
    }

    const text = await response.text();
    return {
      data: text ? JSON.parse(text) : null,
      response
    };
  }

  return {
    getConfig,
    getSlug,
    isDemoMode,
    slugify,
    isValidSlug,
    normalizePhone,
    isValidHttpUrl,
    buildDestination,
    formatDate,
    buildPublicRedirectUrl,
    getPublicRedirectUrl,
    getDemoRecords,
    getDemoRecord,
    saveDemoRecord,
    deleteDemoRecord,
    supabaseRequest
  };
})();
