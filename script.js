const apiKey = "2f6bd57be5c6fe67a9534e725f0d5484";

const cityInput = document.getElementById("cityInput");
const weatherCard = document.getElementById("weatherCard");

cityInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") getWeather();
});

function setBackground(weather) {
  document.body.className = "";
  if (weather.includes("clear")) document.body.classList.add("clear");
  else if (weather.includes("cloud")) document.body.classList.add("clouds");
  else if (weather.includes("rain")) document.body.classList.add("rain");
  else if (weather.includes("snow")) document.body.classList.add("snow");
}

function getWeather() {
  const city = cityInput.value.trim();
  if (!city) return alert("⚠️ Nama kota jangan kosong");

  weatherCard.style.display = "block";
  weatherCard.innerHTML = `<div class="spinner"></div>`;

  // CURRENT WEATHER
  fetch(
    `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
      city,
    )}&units=metric&lang=id&appid=${apiKey}`,
  )
    .then((res) => {
      if (!res.ok) throw new Error("Kota tidak ditemukan");
      return res.json();
    })
    .then((data) => {
      setBackground(data.weather[0].main.toLowerCase());

      weatherCard.innerHTML = `
        <h2>${data.name}</h2>
        <img src="https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png">
        <p class="temp">🌡️ ${Math.round(data.main.temp)}°C</p>
        <p>${data.weather[0].description}</p>
        <p>💧 ${data.main.humidity}% | 💨 ${data.wind.speed} m/s</p>
        <div class="forecast" id="forecast"></div>
      `;

      return fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(
          city,
        )}&units=metric&lang=id&appid=${apiKey}`,
      );
    })
    .then((res) => res.json())
    .then((forecastData) => {
      const forecastDiv = document.getElementById("forecast");
      const days = {};

      forecastData.list.forEach((item) => {
        const date = item.dt_txt.split(" ")[0];
        if (!days[date] && Object.keys(days).length < 5) {
          days[date] = item;
        }
      });

      Object.values(days).forEach((day) => {
        const d = new Date(day.dt * 1000).toLocaleDateString("id-ID", {
          weekday: "short",
        });

        forecastDiv.innerHTML += `
          <div class="day">
            <p>${d}</p>
            <img src="https://openweathermap.org/img/wn/${day.weather[0].icon}.png">
            <p>${Math.round(day.main.temp)}°C</p>
          </div>
        `;
      });
    })
    .catch((err) => {
      console.error(err);
      weatherCard.innerHTML = `<p style="color:red">❌ ${err.message}</p>`;
    });
}
