(() => {
  const title = document.getElementById("status-title");
  const message = document.getElementById("status-message");
  const fallback = document.getElementById("fallback-link");
  const spinner = document.querySelector(".spinner");

  function showError(error) {
    spinner.classList.add("hidden");
    title.textContent = "Não foi possível abrir";
    message.textContent = error.message || "O destino do QR não está disponível.";
  }

  async function loadRecord() {
    if (QRUtils.isDemoMode()) {
      return QRUtils.getDemoRecord();
    }

    const slug = encodeURIComponent(QRUtils.getSlug());
    const result = await QRUtils.supabaseRequest(
      `/rest/v1/qr_links?slug=eq.${slug}&active=eq.true&select=id,slug,label,destination_type,phone,message,custom_url,active&limit=1`
    );

    if (!Array.isArray(result.data) || result.data.length === 0) {
      throw new Error("Este QR não existe ou está desativado.");
    }

    return result.data[0];
  }

  async function start() {
    try {
      const record = await loadRecord();
      const destination = QRUtils.buildDestination(record);

      title.textContent =
        record.destination_type === "url"
          ? "Abrindo o link..."
          : "Abrindo o WhatsApp...";

      fallback.href = destination;
      fallback.classList.remove("hidden");

      window.location.replace(destination);
    } catch (error) {
      console.error(error);
      showError(error);
    }
  }

  start();
})();
