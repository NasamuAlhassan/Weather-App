/* =============================================
   LUMINA WEATHER — Production-grade JavaScript
   Fully rewritten for clarity, modularity & best practices
   ============================================= */

const API_KEY = 'bd5e378503939ddaee76f12ad7a97608';

/* State */
let currentUnit = 'C';
let currentData = null;
let forecastData = null;

/* DOM references */
const elements = {
    body: document.body,
    searchInput: document.getElementById('search-input'),
    searchBtn: document.getElementById('search-btn'),
    geoBtn: document.getElementById('geolocation-btn'),
    celsiusBtn: document.getElementById('celsius-btn'),
    fahrenheitBtn: document.getElementById('fahrenheit-btn'),
    cityName: document.getElementById('city-name'),
    dateEl: document.getElementById('date'),
    temperature: document.getElementById('temperature'),
    tempUnit: document.getElementById('temp-unit'),
    description: document.getElementById('weather-description'),
    icon: document.getElementById('weather-icon'),
    feelsLike: document.getElementById('feels-like'),
    humidity: document.getElementById('humidity'),
    windSpeed: document.getElementById('wind-speed'),
    visibility: document.getElementById('visibility'),
    forecastContainer: document.getElementById('forecast-container'),
    errorToast: document.getElementById('error-message')
};

/* Utilities */
const kelvinTo = (k, unit) => unit === 'C' 
    ? Math.round(k - 273.15) 
    : Math.round((k - 273.15) * 9/5 + 32);

const updateUnitButtons = () => {
    elements.celsiusBtn.classList.toggle('active', currentUnit === 'C');
    elements.fahrenheitBtn.classList.toggle('active', currentUnit === 'F');
};

const setBackground = (condition) => {
    const lower = condition.toLowerCase();
    let bg = 'linear-gradient(135deg, #0f172a, #1e2937)';
    
    if (lower.includes('clear')) bg = 'linear-gradient(135deg, #0ea5e9, #f59e0b)';
    else if (lower.includes('cloud')) bg = 'linear-gradient(135deg, #64748b, #334155)';
    else if (lower.includes('rain') || lower.includes('drizzle')) bg = 'linear-gradient(135deg, #1e2937, #334155)';
    else if (lower.includes('thunderstorm')) bg = 'linear-gradient(135deg, #1e2937, #334155)';
    else if (lower.includes('snow')) bg = 'linear-gradient(135deg, #e0f2fe, #64748b)';
    
    elements.body.style.background = bg;
};

const getFormattedDate = () => 
    new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

const showToast = (message) => {
    elements.errorToast.textContent = `⚠️ ${message}`;
    elements.errorToast.classList.remove('hidden');
    setTimeout(() => elements.errorToast.classList.add('hidden'), 4800);
};

/* API */
const fetchCurrent = async (query) => {
    try {
        const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(query)}&appid=${API_KEY}`);
        if (!res.ok) throw new Error(res.status === 404 ? 'City not found' : 'Failed to fetch weather');
        return await res.json();
    } catch (err) {
        showToast(err.message);
        return null;
    }
};

const fetchForecast = async (query) => {
    try {
        const res = await fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(query)}&appid=${API_KEY}`);
        if (!res.ok) throw new Error('Forecast unavailable');
        const data = await res.json();
        return data.list;
    } catch (err) {
        console.error(err);
        return null;
    }
};

/* Render */
const renderCurrent = (data) => {
    currentData = data;
    
    elements.cityName.textContent = `${data.name}, ${data.sys.country}`;
    elements.dateEl.textContent = getFormattedDate();
    
    const temp = kelvinTo(data.main.temp, currentUnit);
    elements.temperature.textContent = temp;
    elements.tempUnit.textContent = `°${currentUnit}`;
    
    elements.description.textContent = data.weather[0].description;
    elements.icon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;
    
    elements.feelsLike.textContent = `${kelvinTo(data.main.feels_like, currentUnit)}°`;
    elements.humidity.textContent = `${data.main.humidity}%`;
    
    const wind = currentUnit === 'C' 
        ? `${(data.wind.speed * 3.6).toFixed(1)} km/h` 
        : `${(data.wind.speed * 2.237).toFixed(1)} mph`;
    elements.windSpeed.textContent = wind;
    
    const vis = currentUnit === 'C' 
        ? `${(data.visibility / 1000).toFixed(1)} km` 
        : `${(data.visibility / 1000 * 0.621371).toFixed(1)} mi`;
    elements.visibility.textContent = vis;
    
    setBackground(data.weather[0].main);
};

const renderForecast = (list) => {
    forecastData = list;
    elements.forecastContainer.innerHTML = '';
    
    const daily = {};
    list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const key = date.toISOString().split('T')[0];
        if (!daily[key]) {
            daily[key] = { date, temps: [], icons: [], descs: [] };
        }
        daily[key].temps.push(item.main.temp);
        daily[key].icons.push(item.weather[0].icon);
        daily[key].descs.push(item.weather[0].description);
    });
    
    const nextFive = Object.values(daily).slice(1, 6);
    
    nextFive.forEach(day => {
        const max = Math.max(...day.temps);
        const min = Math.min(...day.temps);
        const icon = day.icons[Math.floor(day.icons.length / 2)];
        
        const card = document.createElement('div');
        card.className = 'forecast-card glass';
        card.innerHTML = `
            <div class="day-name">${day.date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
            <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="weather">
            <div class="forecast-temps">
                <span class="max-temp">${kelvinTo(max, currentUnit)}°</span>
                <span class="min-temp">${kelvinTo(min, currentUnit)}°</span>
            </div>
            <div style="margin-top:14px;font-size:0.97rem;opacity:0.85;">${day.descs[0]}</div>
        `;
        elements.forecastContainer.appendChild(card);
    });
};

const loadWeather = async (query) => {
    elements.temperature.classList.add('loading');
    elements.forecastContainer.innerHTML = `<div class="forecast-card glass" style="grid-column:1/-1;text-align:center;padding:4rem;color:var(--text-muted)">Loading latest forecast...</div>`;
    
    const current = await fetchCurrent(query);
    if (!current) {
        elements.temperature.classList.remove('loading');
        return;
    }
    
    renderCurrent(current);
    
    const forecast = await fetchForecast(query);
    if (forecast) renderForecast(forecast);
    
    elements.temperature.classList.remove('loading');
};

const toggleTemperatureUnit = (unit) => {
    if (currentUnit === unit) return;
    currentUnit = unit;
    updateUnitButtons();
    
    if (currentData) {
        renderCurrent(currentData);
        if (forecastData) renderForecast(forecastData);
    }
};

/* Event listeners */
const attachListeners = () => {
    elements.searchBtn.addEventListener('click', () => {
        const q = elements.searchInput.value.trim();
        if (q) loadWeather(q);
    });
    
    elements.searchInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') {
            const q = elements.searchInput.value.trim();
            if (q) loadWeather(q);
        }
    });
    
    elements.geoBtn.addEventListener('click', () => {
        if (!navigator.geolocation) return showToast('Geolocation not supported by your browser');
        
        elements.geoBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        
        navigator.geolocation.getCurrentPosition(async (pos) => {
            try {
                const { latitude, longitude } = pos.coords;
                const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}`);
                const data = await res.json();
                elements.searchInput.value = data.name;
                loadWeather(data.name);
            } catch {
                showToast('Could not fetch weather for your location');
            } finally {
                elements.geoBtn.innerHTML = '<i class="fas fa-location-dot"></i>';
            }
        }, () => {
            showToast('Location permission was denied');
            elements.geoBtn.innerHTML = '<i class="fas fa-location-dot"></i>';
        });
    });
    
    elements.celsiusBtn.addEventListener('click', () => toggleTemperatureUnit('C'));
    elements.fahrenheitBtn.addEventListener('click', () => toggleTemperatureUnit('F'));
};

/* Initialize */
const initializeApp = () => {
    updateUnitButtons();
    elements.dateEl.textContent = getFormattedDate();
    
    // Start with London (beautiful default)
    loadWeather('London');
    
    attachListeners();
    
    console.log('%c🚀 Lumina Weather — Fully rewritten, premium, production-ready experience', 'color:#00d4ff;font-weight:700;font-size:13px');
};

window.onload = initializeApp;