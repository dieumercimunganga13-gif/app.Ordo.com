const PIN_HASH_KEY = "ordo_pin_hash";
const LOCKED_KEY = "ordo_session_locked";
const UNLOCKED_KEY = "ordo_session_unlocked";
const NEXT_PAGE_KEY = "ordo_next_page";
const LOCK_PAGE = "lock.html";

// Garde-fou immédiat : bloque l'accès aux pages protégées tant que la session n'est pas déverrouillée
(function enforceLockGuard() {
  const isStandalone = document.body?.classList.contains("lock-standalone");
  const isUnlocked = sessionStorage.getItem(UNLOCKED_KEY) === "1";
  const isExplicitlyLocked = sessionStorage.getItem(LOCKED_KEY) === "1";

  if (!isStandalone && (isExplicitlyLocked || !isUnlocked)) {
    const currentFile =
      window.location.pathname.split("/").pop() || "index.html";
    if (currentFile !== LOCK_PAGE) {
      sessionStorage.setItem(NEXT_PAGE_KEY, currentFile);
      window.location.replace(LOCK_PAGE);
    }
  }
})();

document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.getElementById("logoutBtn");
  const overlay = document.getElementById("lockScreen");
  const panelEl = overlay?.querySelector(".lock-panel") || null;
  const form = document.getElementById("lockForm");
  const pinBoxesContainer = document.getElementById("pinBoxes");
  const digitInputs = overlay
    ? Array.from(overlay.querySelectorAll(".pin-digit"))
    : [];
  const pinInput = document.getElementById("lockPinInput");
  const confirmInput = document.getElementById("lockPinConfirm");
  const submitBtn = document.getElementById("lockSubmitBtn");
  const resetBtn = document.getElementById("lockResetBtn");
  const titleEl = document.getElementById("lockTitle");
  const subtitleEl = document.getElementById("lockSubtitle");
  const errorEl = document.getElementById("lockError");

  const isStandalone = document.body.classList.contains("lock-standalone");
  let mode = "unlock"; // "setup" | "unlock"

  async function hashPin(pin) {
    const data = new TextEncoder().encode(pin);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function clearDigits() {
    digitInputs.forEach((input) => {
      input.value = "";
      input.classList.remove("is-filled");
    });
  }

  function getDigitsPin() {
    return digitInputs.map((input) => input.value).join("");
  }

  function setMode(nextMode) {
    mode = nextMode;
    if (errorEl) errorEl.textContent = "";
    clearDigits();
    if (pinInput) pinInput.value = "";
    if (confirmInput) confirmInput.value = "";

    if (mode === "setup") {
      panelEl?.classList.add("is-setup");
      if (titleEl) titleEl.textContent = "Créer un code PIN";
      if (subtitleEl) {
        subtitleEl.textContent =
          "Choisissez un PIN numérique (4 à 8 chiffres).";
      }

      digitInputs.forEach((input) => {
        input.required = false;
        input.disabled = true;
      });

      if (pinInput) {
        pinInput.classList.remove("is-hidden");
        pinInput.required = true;
        pinInput.disabled = false;
      }
      if (confirmInput) {
        confirmInput.classList.remove("is-hidden");
        confirmInput.required = true;
        confirmInput.disabled = false;
      }

      if (submitBtn) submitBtn.textContent = "Enregistrer le PIN";
      resetBtn?.classList.add("is-hidden");
      pinInput?.focus();
    } else {
      panelEl?.classList.remove("is-setup");
      if (titleEl) titleEl.textContent = "Bonjour Dieumerci :)";
      if (subtitleEl) subtitleEl.textContent = "Entrez le code pin";

      digitInputs.forEach((input) => {
        input.disabled = false;
        input.required = true;
      });

      if (pinInput) {
        pinInput.classList.add("is-hidden");
        pinInput.required = false;
        pinInput.disabled = true;
      }
      if (confirmInput) {
        confirmInput.classList.add("is-hidden");
        confirmInput.required = false;
        confirmInput.disabled = true;
      }

      if (submitBtn) submitBtn.textContent = "Déverrouiller";
      resetBtn?.classList.remove("is-hidden");
      digitInputs[0]?.focus();
    }
  }

  function openLockScreen() {
    sessionStorage.setItem(LOCKED_KEY, "1");
    sessionStorage.removeItem(UNLOCKED_KEY);
    if (!overlay || !form) {
      window.location.replace(LOCK_PAGE);
      return;
    }
    const hasPin = Boolean(localStorage.getItem(PIN_HASH_KEY));
    setMode(hasPin ? "unlock" : "setup");
    overlay.classList.remove("is-hidden");
  }

  function closeLockScreen() {
    sessionStorage.removeItem(LOCKED_KEY);
    sessionStorage.setItem(UNLOCKED_KEY, "1");

    const nextPage = sessionStorage.getItem(NEXT_PAGE_KEY) || "index.html";
    sessionStorage.removeItem(NEXT_PAGE_KEY);

    if (isStandalone) {
      window.location.replace(nextPage === LOCK_PAGE ? "index.html" : nextPage);
      return;
    }
    overlay?.classList.add("is-hidden");
    if (errorEl) errorEl.textContent = "";
  }

  function goToLockPage() {
    sessionStorage.removeItem(UNLOCKED_KEY);
    sessionStorage.setItem(LOCKED_KEY, "1");
    if (!isStandalone) {
      window.location.href = LOCK_PAGE;
      return;
    }
    openLockScreen();
  }

  // Toujours brancher le bouton Déconnexion, même sans overlay sur la page
  logoutBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    goToLockPage();
  });

  if (!overlay || !form) {
    if (
      sessionStorage.getItem(LOCKED_KEY) === "1" ||
      sessionStorage.getItem(UNLOCKED_KEY) !== "1"
    ) {
      window.location.replace(LOCK_PAGE);
    }
    return;
  }

  // Navigation clavier sur les 4 inputs
  digitInputs.forEach((input, idx) => {
    input.addEventListener("input", () => {
      const digitsOnly = input.value.replace(/\D+/g, "");
      input.value = digitsOnly.slice(-1);
      input.classList.toggle("is-filled", Boolean(input.value));

      if (input.value && idx < digitInputs.length - 1) {
        digitInputs[idx + 1].focus();
      }
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value && idx > 0) {
        digitInputs[idx - 1].value = "";
        digitInputs[idx - 1].classList.remove("is-filled");
        digitInputs[idx - 1].focus();
      }
    });
  });

  // Collage d'un PIN sur les 4 cases
  pinBoxesContainer?.addEventListener("paste", (e) => {
    if (mode !== "unlock") return;
    const text = (e.clipboardData?.getData("text") || "").replace(/\D+/g, "");
    if (!text) return;
    e.preventDefault();

    digitInputs.forEach((input, idx) => {
      input.value = text[idx] || "";
      input.classList.toggle("is-filled", Boolean(input.value));
    });

    const nextIdx = Math.min(text.length, digitInputs.length - 1);
    digitInputs[nextIdx]?.focus();
  });

  pinInput?.addEventListener("input", () => {
    pinInput.value = pinInput.value.replace(/\D+/g, "");
  });

  confirmInput?.addEventListener("input", () => {
    confirmInput.value = confirmInput.value.replace(/\D+/g, "");
  });

  resetBtn?.addEventListener("click", () => {
    localStorage.removeItem(PIN_HASH_KEY);
    setMode("setup");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (errorEl) errorEl.textContent = "";

    if (mode === "setup") {
      const pin = (pinInput?.value || "").trim();
      const confirmPin = (confirmInput?.value || "").trim();

      if (!/^\d{4,8}$/.test(pin)) {
        if (errorEl) {
          errorEl.textContent = "Le PIN doit contenir entre 4 et 8 chiffres.";
        }
        pinInput?.focus();
        return;
      }

      if (pin !== confirmPin) {
        if (errorEl) {
          errorEl.textContent = "Les deux codes PIN ne correspondent pas.";
        }
        confirmInput?.focus();
        return;
      }

      localStorage.setItem(PIN_HASH_KEY, await hashPin(pin));
      closeLockScreen();
      return;
    }

    const pin = getDigitsPin();
    if (!/^\d{4}$/.test(pin)) {
      if (errorEl) errorEl.textContent = "Entrez les 4 chiffres du code PIN.";
      const firstEmpty = digitInputs.find((i) => !i.value) || digitInputs[0];
      firstEmpty?.focus();
      return;
    }

    const savedHash = localStorage.getItem(PIN_HASH_KEY);
    const enteredHash = await hashPin(pin);
    if (!savedHash || enteredHash !== savedHash) {
      if (errorEl) errorEl.textContent = "Code PIN incorrect.";
      clearDigits();
      digitInputs[0]?.focus();
      return;
    }

    closeLockScreen();
  });

  if (isStandalone) {
    openLockScreen();
  } else if (
    sessionStorage.getItem(LOCKED_KEY) === "1" ||
    sessionStorage.getItem(UNLOCKED_KEY) !== "1"
  ) {
    window.location.replace(LOCK_PAGE);
  }
});
