(() => {
  const currentUrl = new URL(window.location.href);
  const slug = currentUrl.searchParams.get("slug");

  if (!slug) {
    return;
  }

  const qrUrl = new URL("qr.html", currentUrl);
  qrUrl.search = "";
  qrUrl.searchParams.set("slug", slug);
  window.location.replace(qrUrl.href);
})();
