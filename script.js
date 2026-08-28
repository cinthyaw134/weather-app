const apiKey = "2f6bd57be5c6fe67a9534e725f0d5484";

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const themeBtn = document.getElementById("themeBtn");
const unitBtn = document.getElementById("unitBtn");
const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");

let currentUnit = "metric";
let lastWeatherData = null;

const weatherEmoji = {
  Clear: "☀️",
  Clouds: "🌤️",
  Rain: "🌧️",
  Drizzle: "🌦️",
  Thunderstorm: "⛈️",
  Snow: "❄️",
  Mist: "🌫️",
  Smoke: "🌫️",
  Haze: "🌫️",
  Dust: "🌫️",
  Fog: "🌫️",
  Sand: "🌫️",
  Ash: "🌋",
  Squall: "💨",
  Tornado: "🌪️"
};

function setLoading(active) {
  loading.classList.toggle("active", active);
}

function showError(message) {
  errorMessage.textContent = `⚠️ ${message}`;
  errorMessage.classList.add("active");
}

function hideError() {
  errorMessage.classList.remove("active");
}

function formatTime(timestamp) {
  return new Date(timestamp * 1000).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit"
  }) + " WIB";
}

function formatDay(timestamp) {
  return new Date(timestamp * 1000).toLocaleDateString("id-ID", {
    weekday: "short"
  });
}

function formatDescription(text) {
  return text
    ? text.charAt(0).toUpperCase() + text.slice(1)
    : "-";
}

function getWindSpeed(speed) {
  return currentUnit === "metric"
    ? `${Math.round(speed * 3.6)} km/jam`
    : `${Math.round(speed)} mph`;
}

function getTemp(temp) {
  return `${Math.round(temp)}°C`;
}

function getAirQuality() {
  return "Baik";
}

function renderCurrent(data) {
  lastWeatherData = data;

  const weather = data.weather[0];
  const main = data.main;

  document.getElementById("cityName").textContent = `Cuaca di ${data.name}`;
  document.getElementById("countryName").textContent = data.sys.country || "Indonesia";
  document.getElementById("temperature").innerHTML = `${Math.round(main.temp)}<span>°C</span>`;
  document.getElementById("description").textContent = formatDescription(weather.description);
  document.getElementById("feelsLike").textContent = `Terasa seperti ${Math.round(main.feels_like)}°C`;
  document.getElementById("weatherIcon").textContent = weatherEmoji[weather.main] || "🌤️";

  document.getElementById("humidityMini").textContent = `${main.humidity}%`;
  document.getElementById("detailTemp").textContent = `${Math.round(main.temp)}°C`;
  document.getElementById("detailHumidity").textContent = `${main.humidity}%`;
  document.getElementById("wind").textContent = getWindSpeed(data.wind.speed);
  document.getElementById("visibility").textContent =
    data.visibility ? `${(data.visibility / 1000).toFixed(1)} km` : "-";
  document.getElementById("pressure").textContent = `${main.pressure} hPa`;
  document.getElementById("airQuality").textContent = getAirQuality();
  document.getElementById("updatedAt").textContent = formatTime(data.dt);

  document.title = `Weather App - ${data.name}`;
}

function renderForecast(data) {
  const forecast = document.getElementById("forecast");
  const grouped = {};

  data.list.forEach(item => {
    const date = item.dt_txt.split(" ")[0];
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(item);
  });

  const days = Object.values(grouped).slice(0, 5);

  forecast.innerHTML = days.map((items, index) => {
    const best = items.reduce((closest, item) => {
      const hour = new Date(item.dt * 1000).getHours();
      const closestHour = new Date(closest.dt * 1000).getHours();
      return Math.abs(hour - 12) < Math.abs(closestHour - 12) ? item : closest;
    }, items[0]);

    const weather = best.weather[0];
    const min = Math.min(...items.map(x => x.main.temp_min));
    const max = Math.max(...items.map(x => x.main.temp_max));

    return `
      <article class="day">
        <div class="day-name">${index === 0 ? "Hari Ini" : formatDay(best.dt)}</div>
        <div class="day-icon">${weatherEmoji[weather.main] || "🌤️"}</div>
        <div class="day-desc">${formatDescription(weather.description)}</div>
        <div class="day-temp">${Math.round(max)}° <span>/ ${Math.round(min)}°</span></div>
      </article>
    `;
  }).join("");
}

async function getWeather() {
  const city = cityInput.value.trim();

  if (!city) {
    showError("Masukkan nama kota terlebih dahulu.");
    cityInput.focus();
    return;
  }

  hideError();
  setLoading(true);
  searchBtn.disabled = true;
  searchBtn.textContent = "...";

  try {
    const currentUrl =
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}` +
      `&units=${currentUnit}&lang=id&appid=${apiKey}`;

    const currentResponse = await fetch(currentUrl);

    if (!currentResponse.ok) {
      throw new Error("Kota tidak ditemukan. Coba periksa ejaan nama kotanya.");
    }

    const currentData = await currentResponse.json();

    const forecastUrl =
      `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}` +
      `&units=${currentUnit}&lang=id&appid=${apiKey}`;

    const forecastResponse = await fetch(forecastUrl);

    if (!forecastResponse.ok) {
      throw new Error("Data prakiraan cuaca gagal diambil.");
    }

    const forecastData = await forecastResponse.json();

    renderCurrent(currentData);
    renderForecast(forecastData);

  } catch (error) {
    console.error(error);
    showError(error.message || "Terjadi kesalahan saat mengambil data cuaca.");
  } finally {
    setLoading(false);
    searchBtn.disabled = false;
    searchBtn.textContent = "Cari";
  }
}

function toggleTheme() {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  themeBtn.textContent = isDark ? "☀" : "☾";
  localStorage.setItem("weatherTheme", isDark ? "dark" : "light");
}

function loadTheme() {
  const savedTheme = localStorage.getItem("weatherTheme");
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    themeBtn.textContent = "☀";
  }
}

function toggleUnit() {
  currentUnit = currentUnit === "metric" ? "imperial" : "metric";
  unitBtn.innerHTML = currentUnit === "metric" ? "°C <span>⌄</span>" : "°F <span>⌄</span>";

  if (lastWeatherData) {
    getWeather();
  }
}

searchBtn.addEventListener("click", getWeather);
themeBtn.addEventListener("click", toggleTheme);
unitBtn.addEventListener("click", toggleUnit);

cityInput.addEventListener("keydown", event => {
  if (event.key === "Enter") getWeather();
});

loadTheme();
