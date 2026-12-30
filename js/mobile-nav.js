document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.querySelector(".sidebar");
  const header = document.querySelector(".box-header");
  if (!sidebar || !header) return;

  // Bouton burger injecté à gauche du titre
  const burger = document.createElement("button");
  burger.type = "button";
  burger.className = "menu-toggle-btn";
  burger.setAttribute("aria-label", "Ouvrir le menu");
  burger.setAttribute("aria-expanded", "false");
  burger.innerHTML = `
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6"></line>
      <line x1="3" y1="12" x2="21" y2="12"></line>
      <line x1="3" y1="18" x2="21" y2="18"></line>
    </svg>
  `;

  header.prepend(burger);

  // Fond sombre cliquable pour fermer le tiroir
  const backdrop = document.createElement("div");
  backdrop.className = "sidebar-backdrop";
  document.body.appendChild(backdrop);

  function setOpen(isOpen) {
    document.body.classList.toggle("sidebar-open", isOpen);
    burger.setAttribute("aria-expanded", String(isOpen));
  }

  burger.addEventListener("click", () => {
    setOpen(!document.body.classList.contains("sidebar-open"));
  });

  backdrop.addEventListener("click", () => setOpen(false));

  sidebar.querySelectorAll("nav a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });
});
