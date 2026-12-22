const input = document.querySelector('#cityInput');
const button = document.querySelector('#searchBtn');
const statusEl = document.querySelector('#status');
const weatherEl = document.querySelector('#weather');
const CACHE_TTL = 15 * 60 * 1000;

const weatherCodes = {
  0:['Ochiq havo','☀️'],1:['Asosan ochiq','🌤️'],2:['Qisman bulutli','⛅'],3:['Bulutli','☁️'],
  45:['Tuman','🌫️'],48:['Qirovli tuman','🌫️'],51:['Yengil mayda yomg‘ir','🌦️'],53:['Mayda yomg‘ir','🌦️'],55:['Kuchli mayda yomg‘ir','🌧️'],
  61:['Yengil yomg‘ir','🌦️'],63:['Yomg‘ir','🌧️'],65:['Kuchli yomg‘ir','🌧️'],71:['Yengil qor','🌨️'],73:['Qor','❄️'],75:['Kuchli qor','❄️'],
  80:['Yomg‘ir jala','🌧️'],81:['Kuchli jala','🌧️'],82:['Juda kuchli jala','⛈️'],95:['Momaqaldiroq','⛈️'],96:['Do‘l bilan momaqaldiroq','⛈️'],99:['Kuchli do‘l va momaqaldiroq','⛈️']
};

function setStatus(message, isError=false){ statusEl.textContent=message; statusEl.className=isError?'status error':'status'; }
function cacheKey(city){ return `weather-cache:${city.toLocaleLowerCase()}`; }
function readCache(city){
  try { const item=JSON.parse(localStorage.getItem(cacheKey(city))); if(item && Date.now()-item.savedAt<CACHE_TTL) return item.data; }
  catch(_) {} return null;
}
function saveCache(city,data){ try{localStorage.setItem(cacheKey(city),JSON.stringify({savedAt:Date.now(),data}));}catch(_){} }

async function getWeather(){
  const city=input.value.trim();
  if(!city){setStatus('Iltimos, shahar nomini kiriting.',true);return;}
  button.disabled=true; button.textContent='Qidirilmoqda...'; setStatus('Ob-havo ma’lumotlari yuklanmoqda...');
  try{
    let data=readCache(city); let fromCache=!!data;
    if(!data){
      const geoRes=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=uz&format=json`);
      if(!geoRes.ok) throw new Error('Shaharni qidirishda xatolik yuz berdi.');
      const geo=await geoRes.json();
      if(!geo.results?.length) throw new Error('Bu nomdagi shahar topilmadi. Boshqa nom kiriting.');
      const place=geo.results[0];
      const params=new URLSearchParams({latitude:place.latitude,longitude:place.longitude,current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',timezone:'auto'});
      const res=await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if(!res.ok) throw new Error('Ob-havo serveridan javob olish imkoni bo‘lmadi.');
      const forecast=await res.json(); data={place, current:forecast.current, units:forecast.current_units}; saveCache(city,data);
    }
    render(data,fromCache);
  }catch(err){setStatus(err.message||'Noma’lum xatolik yuz berdi.',true);}
  finally{button.disabled=false;button.textContent='Qidirish';}
}
function render(data,fromCache){
  const c=data.current,p=data.place; const [desc,icon]=weatherCodes[c.weather_code]||['Ob-havo ma’lumoti','🌡️'];
  document.querySelector('#place').textContent=[p.name,p.admin1,p.country].filter(Boolean).join(', ');
  document.querySelector('#temperature').textContent=Math.round(c.temperature_2m);
  document.querySelector('#description').textContent=desc;
  document.querySelector('#weatherIcon').textContent=icon;
  document.querySelector('#humidity').textContent=`${c.relative_humidity_2m}%`;
  document.querySelector('#wind').textContent=`${Math.round(c.wind_speed_10m)} km/soat`;
  document.querySelector('#feels').textContent=`${Math.round(c.apparent_temperature)}°C`;
  document.querySelector('#updated').textContent=`Yangilangan: ${new Date(c.time).toLocaleString('uz-UZ')} ${fromCache?'· keshdan olindi':''}`;
  weatherEl.hidden=false; setStatus(fromCache?'Saqlangan ma’lumot ko‘rsatildi.':'Ma’lumot muvaffaqiyatli yangilandi.');
}
button.addEventListener('click',getWeather);
input.addEventListener('keydown',e=>{if(e.key==='Enter')getWeather();});
getWeather();
