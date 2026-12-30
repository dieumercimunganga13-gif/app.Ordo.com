document.addEventListener("DOMContentLoaded", () => {
  const monthYearEl = document.getElementById("calendarMonthYear");
  const gridEl = document.getElementById("calendarGrid");
  const prevBtn = document.getElementById("prevMonthBtn");
  const nextBtn = document.getElementById("nextMonthBtn");
  const todayBtn = document.getElementById("todayBtn");
  const eventsTitleEl = document.getElementById("calendarEventsTitle");
  const eventsListEl = document.getElementById("calendarEventsList");

  if (!monthYearEl || !gridEl) return;

  const STORAGE_KEY = "ordo_rdvs";
  let currentDate = new Date();
  let selectedDateKey = null;

  function formatDateKey(year, month, day) {
    const m = String(month + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    return `${year}-${m}-${d}`;
  }

  function getRdvs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function showDayRdvs(dateKey) {
    if (!eventsTitleEl || !eventsListEl) return;

    if (!dateKey) {
      eventsTitleEl.textContent = "Rendez-vous du jour";
      eventsListEl.innerHTML = `<p class="calendar-events-empty">Clique sur un jour pour voir ses rendez-vous.</p>`;
      return;
    }

    const dayRdvs = getRdvs()
      .filter((r) => r && r.date === dateKey)
      .sort((a, b) => (a.time || "").localeCompare(b.time || ""));

    const [y, m, d] = dateKey.split("-").map(Number);
    const label = new Intl.DateTimeFormat("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(y, m - 1, d));

    eventsTitleEl.textContent = `Rendez-vous — ${label}`;
    eventsListEl.innerHTML = "";

    if (dayRdvs.length === 0) {
      eventsListEl.innerHTML = `<p class="calendar-events-empty">Aucun rendez-vous prévu ce jour.</p>`;
      return;
    }

    dayRdvs.forEach((rdv) => {
      const item = document.createElement("div");
      item.className = "calendar-event-item";
      item.innerHTML = `
        <strong>${escapeHtml(rdv.title)}</strong>
        <span class="calendar-event-meta">${escapeHtml(rdv.time || "Heure non précisée")}</span>
        ${rdv.details ? `<p class="calendar-event-details">${escapeHtml(rdv.details)}</p>` : ""}
      `;
      eventsListEl.appendChild(item);
    });
  }

  function renderCalendar(date) {
    const year = date.getFullYear();
    const month = date.getMonth();
    const rdvs = getRdvs();

    monthYearEl.textContent = new Intl.DateTimeFormat("fr-FR", {
      month: "long",
      year: "numeric",
    }).format(date);

    const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const today = new Date();

    gridEl.innerHTML = "";

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day is-muted";
      btn.textContent = prevMonthDays - i;
      gridEl.appendChild(btn);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = day;

      const key = formatDateKey(year, month, day);
      const isToday =
        day === today.getDate() &&
        month === today.getMonth() &&
        year === today.getFullYear();

      const dayRdvs = rdvs.filter((r) => r && r.date === key);

      if (isToday) btn.classList.add("is-today");
      if (key === selectedDateKey) btn.classList.add("is-selected");
      if (dayRdvs.length > 0) {
        btn.classList.add("has-rdv");
        btn.title = dayRdvs
          .map((r) => `${r.time || ""} - ${r.title || ""}`.trim())
          .join("\n");
      }

      btn.addEventListener("click", () => {
        selectedDateKey = key;
        renderCalendar(currentDate);
      });

      gridEl.appendChild(btn);
    }

    const remaining = (7 - (gridEl.children.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day is-muted";
      btn.textContent = i;
      gridEl.appendChild(btn);
    }

    showDayRdvs(selectedDateKey);
  }

  prevBtn?.addEventListener("click", () => {
    currentDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() - 1,
      1,
    );
    renderCalendar(currentDate);
  });

  nextBtn?.addEventListener("click", () => {
    currentDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      1,
    );
    renderCalendar(currentDate);
  });

  todayBtn?.addEventListener("click", () => {
    currentDate = new Date();
    selectedDateKey = formatDateKey(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      currentDate.getDate(),
    );
    renderCalendar(currentDate);
  });

  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      renderCalendar(currentDate);
    }
  });

  renderCalendar(currentDate);
});
// const monthYearEl = document.getElementById("calendarMonthYear");
// const gridEl = document.getElementById("calendarGrid");
// const prevBtn = document.getElementById("prevMonthBtn");
// const nextBtn = document.getElementById("nextMonthBtn");
// const todayBtn = document.getElementById("todayBtn");

// let currentDate = new Date();
// let selectedDateKey = null;

// function formatDateKey(year, month, day) {
//   const m = String(month + 1).padStart(2, "0");
//   const d = String(day).padStart(2, "0");
//   return `${year}-${m}-${d}`;
// }

// function renderCalendar(date) {
//   const year = date.getFullYear();
//   const month = date.getMonth();

//   monthYearEl.textContent = new Intl.DateTimeFormat("fr-FR", {
//     month: "long",
//     year: "numeric",
//   }).format(date);

//   const firstDayIndex = (new Date(year, month, 1).getDay() + 6) % 7;
//   const daysInMonth = new Date(year, month + 1, 0).getDate();
//   const prevMonthDays = new Date(year, month, 0).getDate();
//   const today = new Date();

//   gridEl.innerHTML = "";

//   // Jours du mois précédent
//   for (let i = firstDayIndex - 1; i >= 0; i--) {
//     const btn = document.createElement("button");
//     btn.type = "button";
//     btn.className = "cal-day is-muted";
//     btn.textContent = prevMonthDays - i;
//     gridEl.appendChild(btn);
//   }

//   // Jours du mois courant
//   for (let day = 1; day <= daysInMonth; day++) {
//     const btn = document.createElement("button");
//     btn.type = "button";
//     btn.className = "cal-day";
//     btn.textContent = day;

//     const key = formatDateKey(year, month, day);
//     const isToday =
//       day === today.getDate() &&
//       month === today.getMonth() &&
//       year === today.getFullYear();

//     if (isToday) btn.classList.add("is-today");
//     if (key === selectedDateKey) btn.classList.add("is-selected");

//     btn.addEventListener("click", () => {
//       selectedDateKey = key;
//       renderCalendar(currentDate);
//     });

//     gridEl.appendChild(btn);
//   }

//   // Compléter la dernière ligne
//   const remaining = (7 - (gridEl.children.length % 7)) % 7;
//   for (let i = 1; i <= remaining; i++) {
//     const btn = document.createElement("button");
//     btn.type = "button";
//     btn.className = "cal-day is-muted";
//     btn.textContent = i;
//     gridEl.appendChild(btn);
//   }
// }

// prevBtn.addEventListener("click", () => {
//   currentDate = new Date(
//     currentDate.getFullYear(),
//     currentDate.getMonth() - 1,
//     1,
//   );
//   renderCalendar(currentDate);
// });

// nextBtn.addEventListener("click", () => {
//   currentDate = new Date(
//     currentDate.getFullYear(),
//     currentDate.getMonth() + 1,
//     1,
//   );
//   renderCalendar(currentDate);
// });

// todayBtn.addEventListener("click", () => {
//   currentDate = new Date();
//   selectedDateKey = formatDateKey(
//     currentDate.getFullYear(),
//     currentDate.getMonth(),
//     currentDate.getDate(),
//   );
//   renderCalendar(currentDate);
// });

// renderCalendar(currentDate);
