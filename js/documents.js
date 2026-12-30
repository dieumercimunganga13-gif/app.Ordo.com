document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("docForm");
  const titleInput = document.getElementById("docTitle");
  const categoryInput = document.getElementById("docCategory");
  const fileInput = document.getElementById("docFile");
  const fileNameEl = document.getElementById("docFileName");
  const dropzone = document.getElementById("docDropzone");
  const notesInput = document.getElementById("docNotes");
  const statusEl = document.getElementById("docStatus");

  const listEl = document.getElementById("docList");
  const countEl = document.getElementById("docCount");
  const searchInput = document.getElementById("docSearch");
  const filterSelect = document.getElementById("docFilter");

  const previewModal = document.getElementById("docPreviewModal");
  const previewTitle = document.getElementById("docPreviewTitle");
  const previewBody = document.getElementById("docPreviewBody");
  const previewClose = document.getElementById("docPreviewClose");

  if (!form || !listEl || !countEl) return;

  const DB_NAME = "ordo_docs_db";
  const STORE_NAME = "documents";
  let currentPreviewUrl = null;

  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAllDocs() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function addDoc(doc) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(doc);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function deleteDoc(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function closePreview() {
    previewModal?.classList.add("is-hidden");
    if (previewBody) previewBody.innerHTML = "";
    if (currentPreviewUrl) {
      URL.revokeObjectURL(currentPreviewUrl);
      currentPreviewUrl = null;
    }
  }

  function openPreview(doc) {
    if (!previewModal || !previewBody || !previewTitle) return;
    closePreview();

    const url = URL.createObjectURL(doc.blob);
    currentPreviewUrl = url;
    previewTitle.textContent = doc.title;

    if (doc.mimeType.startsWith("image/")) {
      previewBody.innerHTML = `<img src="${url}" alt="${escapeHtml(doc.title)}">`;
    } else if (doc.mimeType === "application/pdf") {
      previewBody.innerHTML = `<iframe src="${url}" title="${escapeHtml(doc.title)}"></iframe>`;
    } else {
      previewBody.innerHTML = `<p class="docs-empty">Aperçu non disponible pour ce format. Utilise le bouton Télécharger.</p>`;
    }

    previewModal.classList.remove("is-hidden");
  }

  function downloadDoc(doc) {
    const url = URL.createObjectURL(doc.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.fileName || doc.title;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function renderDocs() {
    const allDocs = (await getAllDocs()).sort(
      (a, b) => b.createdAt - a.createdAt,
    );
    const query = (searchInput?.value || "").trim().toLowerCase();
    const category = filterSelect?.value || "Toutes";

    const filtered = allDocs.filter((doc) => {
      const matchCat = category === "Toutes" || doc.category === category;
      const matchQuery =
        !query ||
        doc.title.toLowerCase().includes(query) ||
        doc.fileName.toLowerCase().includes(query) ||
        (doc.notes || "").toLowerCase().includes(query);
      return matchCat && matchQuery;
    });

    countEl.textContent = filtered.length;
    listEl.innerHTML = "";

    if (filtered.length === 0) {
      listEl.innerHTML = `<p class="docs-empty">Aucun document enregistré pour le moment.</p>`;
      return;
    }

    filtered.forEach((doc) => {
      const dateStr = new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(doc.createdAt));

      const item = document.createElement("div");
      item.className = "doc-item";
      item.innerHTML = `
        <div class="doc-item-info">
          <h3>${escapeHtml(doc.title)}</h3>
          <div class="doc-meta">${escapeHtml(doc.category)} • ${formatSize(doc.size)} • ${dateStr}</div>
          ${doc.notes ? `<p class="doc-notes">${escapeHtml(doc.notes)}</p>` : ""}
        </div>
        <div class="doc-actions">
          <button type="button" class="doc-btn-secondary btn-preview">Voir</button>
          <button type="button" class="doc-btn-secondary btn-download">Télécharger</button>
          <button type="button" class="doc-delete-btn btn-delete">Supprimer</button>
        </div>
      `;

      item
        .querySelector(".btn-preview")
        .addEventListener("click", () => openPreview(doc));
      item
        .querySelector(".btn-download")
        .addEventListener("click", () => downloadDoc(doc));
      item.querySelector(".btn-delete").addEventListener("click", async () => {
        await deleteDoc(doc.id);
        renderDocs();
      });

      listEl.appendChild(item);
    });
  }

  // Glisser-déposer
  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (fileNameEl) {
      fileNameEl.textContent = file
        ? `${file.name} (${formatSize(file.size)})`
        : "Clique ou glisse un fichier ici";
    }
  });

  ["dragenter", "dragover"].forEach((evt) => {
    dropzone?.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((evt) => {
    dropzone?.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
    });
  });

  dropzone?.addEventListener("drop", (e) => {
    const files = e.dataTransfer?.files;
    if (files?.length && fileInput) {
      fileInput.files = files;
      fileInput.dispatchEvent(new Event("change"));
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const file = fileInput?.files?.[0];
    if (!file) return;

    const newDoc = {
      id: Date.now(),
      title: titleInput.value.trim(),
      category: categoryInput.value,
      notes: notesInput.value.trim(),
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      createdAt: Date.now(),
      blob: file,
    };

    try {
      await addDoc(newDoc);
      form.reset();
      if (fileNameEl)
        fileNameEl.textContent = "Clique ou glisse un fichier ici";
      if (statusEl) statusEl.textContent = "Document enregistré.";
      renderDocs();
    } catch {
      if (statusEl) statusEl.textContent = "Erreur lors de l'enregistrement.";
    }
  });

  searchInput?.addEventListener("input", renderDocs);
  filterSelect?.addEventListener("change", renderDocs);
  previewClose?.addEventListener("click", closePreview);
  previewModal?.addEventListener("click", (e) => {
    if (e.target === previewModal) closePreview();
  });

  renderDocs();
});
