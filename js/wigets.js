document.addEventListener("DOMContentLoaded", () => {
  const timeEl = document.getElementById("widgetClockTime");
  const dateEl = document.getElementById("widgetClockDate");
  const tzEl = document.getElementById("widgetClockTz");

  const tempEl = document.getElementById("widgetWeatherTemp");
  const descEl = document.getElementById("widgetWeatherDesc");
  const cityEl = document.getElementById("widgetWeatherCity");
  const windEl = document.getElementById("widgetWeatherWind");
  const refreshBtn = document.getElementById("widgetWeatherRefresh");

  const WEATHER_LABELS = {
    0: "Ciel dégagé",
    1: "Peu nuageux",
    2: "Partiellement nuageux",
    3: "Couvert",
    45: "Brouillard",
    48: "Brouillard givrant",
    51: "Bruine légère",
    53: "Bruine modérée",
    61: "Pluie faible",
    63: "Pluie modérée",
    65: "Pluie forte",
    71: "Neige faible",
    73: "Neige modérée",
    80: "Averses",
    95: "Orage",
  };

  function updateClock() {
    if (!timeEl || !dateEl) return;
    const now = new Date();
    timeEl.textContent = now.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    dateEl.textContent = now.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    if (tzEl) {
      tzEl.textContent =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";
    }
  }

  async function fetchWeatherByCoords(lat, lon, label = "Position actuelle") {
    if (!tempEl || !descEl) return;
    try {
      descEl.textContent = "Chargement...";
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP");
      const data = await res.json();
      const current = data.current;

      tempEl.textContent = `${Math.round(current.temperature_2m)}°C`;
      descEl.textContent =
        WEATHER_LABELS[current.weather_code] || "Météo locale";
      if (cityEl) cityEl.textContent = label;
      if (windEl)
        windEl.textContent = `Vent ${Math.round(current.wind_speed_10m)} km/h`;
    } catch {
      descEl.textContent = "Météo indisponible";
      if (windEl) windEl.textContent = "";
    }
  }

  function loadWeather() {
    const fallbackLat = 49.38;
    const fallbackLon = 2.42;

    if (!navigator.geolocation) {
      fetchWeatherByCoords(fallbackLat, fallbackLon, "Clermont");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchWeatherByCoords(
          pos.coords.latitude,
          pos.coords.longitude,
          "Position actuelle",
        );
      },
      () => {
        fetchWeatherByCoords(fallbackLat, fallbackLon, "Clermont");
      },
      { timeout: 6000 },
    );
  }

  updateClock();
  setInterval(updateClock, 1000);

  refreshBtn?.addEventListener("click", loadWeather);
  loadWeather();
});
