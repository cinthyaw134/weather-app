const apiKey = "2f6bd57be5c6fe67a9534e725f0d5484";

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const unitBtn = document.getElementById("unitBtn");
const themeBtn = document.getElementById("themeBtn");
const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");

let unit = localStorage.getItem("weatherUnit") || "metric";
let lastCity = localStorage.getItem("weatherCity") || "";

const aqiInfo = {
  1: { label: "Baik", className: "good" },
  2: { label: "Cukup Baik", className: "fair" },
  3: { label: "Sedang", className: "moderate" },
  4: { label: "Kurang Baik", className: "poor" },
  5: { label: "Sangat Buruk", className: "very-poor" }
};

const weatherDescriptions = {
  "clear sky": "Langit cerah",
  "few clouds": "Awan sedikit",
  "scattered clouds": "Awan tersebar",
  "broken clouds": "Awan pecah",
  "overcast clouds": "Berawan",
  "light rain": "Hujan ringan",
  "moderate rain": "Hujan sedang",
  "heavy intensity rain": "Hujan lebat",
  "very heavy rain": "Hujan sangat lebat",
  "thunderstorm": "Badai petir",
  "mist": "Kabut",
  "fog": "Kabut",
  "haze": "Kabut asap",
  "drizzle": "Gerimis",
  "light intensity drizzle": "Gerimis ringan"
};

function showLoading(show) {
  loading.classList.toggle("active", show);
  searchBtn.disabled = show;
  searchBtn.textContent = show ? "..." : "Cari";
}

function showError(message) {
  errorMessage.textContent = `⚠️ ${message}`;
  errorMessage.classList.add("active");
}

function hideError() {
  errorMessage.classList.remove("active");
}

function updateUnitButton() {
  unitBtn.innerHTML = `${unit === "metric" ? "°C" : "°F"} <span>⌄</span>`;
}

function temperature(value) {
  return `${Math.round(value)}°${unit === "metric" ? "C" : "F"}`;
}

function windSpeed(value) {
  if (unit === "metric") return `${Math.round(value * 3.6)} km/jam`;
  return `${Math.round(value)} mph`;
}

function weatherIcon(code, alt = "Cuaca") {
  return `https://openweathermap.org/img/wn/${code}@2x.png`;
}

function description(text) {
  const key = text.toLowerCase();
  return weatherDescriptions[key] || text.charAt(0).toUpperCase() + text.slice(1);
}

function formatLocalTime(unixSeconds, timezoneOffset) {
  const local = new Date((unixSeconds + timezoneOffset) * 1000);
  return local.toLocaleTimeString("id-ID", { timeZone: "UTC", hour: "2-digit", minute: "2-digit" }) + " WIB";
}

function formatForecastDay(dateString, index) {
  if (index === 0) return "Hari Ini";
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("id-ID", { weekday: "short" });
}

function selectDailyForecast(list) {
  const groups = {};
  list.forEach(item => {
    const date = item.dt_txt.split(" ")[0];
    if (!groups[date]) groups[date] = [];
    groups[date].push(item);
  });

  return Object.entries(groups).slice(0, 5).map(([date, items]) => {
    const midday = items.reduce((best, item) => {
      const hour = Number(item.dt_txt.slice(11, 13));
      const bestHour = Number(best.dt_txt.slice(11, 13));
      return Math.abs(hour - 12) < Math.abs(bestHour - 12) ? item : best;
    }, items[0]);

    return {
      date,
      item: midday,
      min: Math.min(...items.map(x => x.main.temp_min)),
      max: Math.max(...items.map(x => x.main.temp_max))
    };
  });
}

function renderCurrent(data) {
  const weather = data.weather[0];
  const main = data.main;

  document.getElementById("cityName").textContent = `Cuaca di ${data.name}`;
  document.getElementById("countryName").textContent = data.sys.country || "Indonesia";
  document.getElementById("temperature").innerHTML = `${Math.round(main.temp)}<span>°${unit === "metric" ? "C" : "F"}</span>`;
  document.getElementById("description").textContent = description(weather.description);
  document.getElementById("feelsLike").textContent = `Terasa seperti ${temperature(main.feels_like)}`;

  const icon = document.getElementById("weatherIcon");
  icon.src = weatherIcon(weather.icon);
  icon.alt = description(weather.description);

  document.getElementById("humidityMini").textContent = `${main.humidity}%`;
  document.getElementById("detailTemp").textContent = temperature(main.temp);
  document.getElementById("detailHumidity").textContent = `${main.humidity}%`;
  document.getElementById("wind").textContent = windSpeed(data.wind.speed);
  document.getElementById("visibility").textContent = data.visibility ? `${(data.visibility / 1000).toFixed(1)} km` : "--";
  document.getElementById("pressure").textContent = `${main.pressure} hPa`;
  document.getElementById("updatedAt").textContent = formatLocalTime(data.dt, data.timezone || 0);

  document.title = `Weather App - ${data.name}`;
}

function renderAQI(aqi) {
  const info = aqiInfo[aqi] || { label: "Tidak diketahui", className: "unknown" };
  const el = document.getElementById("airQuality");
  el.textContent = info.label;
  el.className = info.className;
}

function renderForecast(data) {
  const forecast = document.getElementById("forecast");
  const days = selectDailyForecast(data.list);

  forecast.innerHTML = days.map((day, index) => {
    const weather = day.item.weather[0];
    return `
      <article class="day">
        <div class="day-name">${formatForecastDay(day.date, index)}</div>
        <img class="day-icon" src="${weatherIcon(weather.icon)}" alt="${description(weather.description)}">
        <div class="day-desc">${description(weather.description)}</div>
        <div class="day-temp">${Math.round(day.max)}° <span>/ ${Math.round(day.min)}°</span></div>
      </article>
    `;
  }).join("");
}

async function fetchJson(url, errorText) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(errorText);
  return response.json();
}

async function getWeather(city = cityInput.value.trim()) {
  if (!city) {
    showError("Masukkan nama kota terlebih dahulu.");
    cityInput.focus();
    return;
  }

  hideError();
  showLoading(true);

  try {
    const currentUrl =
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}` +
      `&units=${unit}&lang=id&appid=${apiKey}`;

    const current = await fetchJson(currentUrl, "Kota tidak ditemukan. Periksa ejaan nama kota.");
    renderCurrent(current);

    const forecastUrl =
      `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}` +
      `&units=${unit}&lang=id&appid=${apiKey}`;

    const forecast = await fetchJson(forecastUrl, "Prakiraan cuaca gagal dimuat.");
    renderForecast(forecast);

    const aqiUrl =
      `https://api.openweathermap.org/data/2.5/air_pollution?lat=${current.coord.lat}` +
      `&lon=${current.coord.lon}&appid=${apiKey}`;

    try {
      const pollution = await fetchJson(aqiUrl, "AQI tidak tersedia.");
      renderAQI(pollution.list?.[0]?.main?.aqi);
    } catch (aqiError) {
      console.warn("AQI gagal dimuat:", aqiError);
      renderAQI(null);
    }

    localStorage.setItem("weatherCity", city);
  } catch (error) {
    console.error(error);
    showError(error.message || "Terjadi kesalahan saat mengambil data cuaca.");
  } finally {
    showLoading(false);
  }
}

function toggleUnit() {
  unit = unit === "metric" ? "imperial" : "metric";
  localStorage.setItem("weatherUnit", unit);
  updateUnitButton();
  if (lastCity) getWeather(lastCity);
}

function toggleTheme() {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  themeBtn.textContent = dark ? "☀" : "☾";
  localStorage.setItem("weatherTheme", dark ? "dark" : "light");
}

function loadTheme() {
  if (localStorage.getItem("weatherTheme") === "dark") {
    document.body.classList.add("dark");
    themeBtn.textContent = "☀";
  }
}

searchBtn.addEventListener("click", () => getWeather());
cityInput.addEventListener("keydown", e => {
  if (e.key === "Enter") getWeather();
});
unitBtn.addEventListener("click", toggleUnit);
themeBtn.addEventListener("click", toggleTheme);

updateUnitButton();
loadTheme();
if (lastCity) {
  cityInput.value = lastCity;
  getWeather(lastCity);
}
