document.addEventListener("DOMContentLoaded", () => {
  const rdvForm = document.getElementById("rdvForm");
  const rdvTitleInput = document.getElementById("rdvTitle");
  const rdvDateInput = document.getElementById("rdvDate");
  const rdvTimeInput = document.getElementById("rdvTime");
  const rdvDetailsInput = document.getElementById("rdvDetails");
  const rdvListEl = document.getElementById("rdvList");
  const rdvCountEl = document.getElementById("rdvCount");

  if (!rdvForm || !rdvListEl || !rdvCountEl) return;

  const STORAGE_KEY = "ordo_rdvs";

  function getLocalDateInputValue() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  if (rdvDateInput) {
    rdvDateInput.value = getLocalDateInputValue();
  }

  function getRdvs() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      const parsed = data ? JSON.parse(data) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveRdvs(rdvs) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rdvs));
  }

  function formatDateFr(dateStr) {
    const [year, month, day] = dateStr.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    return new Intl.DateTimeFormat("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(dateObj);
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function deleteRdv(id) {
    const rdvs = getRdvs().filter((r) => r.id !== id);
    saveRdvs(rdvs);
    renderRdvs();
  }

  function renderRdvs() {
    const rdvs = getRdvs().sort((a, b) =>
      `${a.date || ""} ${a.time || ""}`.localeCompare(
        `${b.date || ""} ${b.time || ""}`,
      ),
    );

    rdvCountEl.textContent = rdvs.length;
    rdvListEl.innerHTML = "";

    if (rdvs.length === 0) {
      rdvListEl.innerHTML = `<p class="rdv-empty">Aucun rendez-vous enregistré pour le moment.</p>`;
      return;
    }

    rdvs.forEach((rdv) => {
      const item = document.createElement("div");
      item.className = "rdv-item";

      item.innerHTML = `
        <div class="rdv-item-info">
          <h3>${escapeHtml(rdv.title)}</h3>
          <div class="rdv-meta">${formatDateFr(rdv.date)} à ${escapeHtml(rdv.time)}</div>
          ${rdv.details ? `<p class="rdv-details">${escapeHtml(rdv.details)}</p>` : ""}
        </div>
        <button type="button" class="rdv-delete-btn" data-id="${rdv.id}">Supprimer</button>
      `;

      item.querySelector(".rdv-delete-btn").addEventListener("click", () => {
        deleteRdv(rdv.id);
      });

      rdvListEl.appendChild(item);
    });
  }

  rdvForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const newRdv = {
      id: Date.now(),
      title: rdvTitleInput.value.trim(),
      date: rdvDateInput.value,
      time: rdvTimeInput.value,
      details: rdvDetailsInput.value.trim(),
    };

    const rdvs = getRdvs();
    rdvs.push(newRdv);
    saveRdvs(rdvs);

    rdvForm.reset();
    if (rdvDateInput) {
      rdvDateInput.value = getLocalDateInputValue();
    }
    renderRdvs();
  });

  renderRdvs();
});
