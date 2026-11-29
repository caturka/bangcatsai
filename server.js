const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.static(__dirname));

function ambilKota(pesan, kataKunci){
  let bersih = pesan.toLowerCase().replace(kataKunci, '').replace('di', '').replace('kota', '').trim();
  let kata = bersih.split(' ')[0] || '';
  if(!kata) return 'Jakarta';
  return kata.charAt(0).toUpperCase() + kata.slice(1);
}

app.post('/api/chat', async (req, res) => {
  const { pesan, mood } = req.body;
  const p = (pesan || '').toLowerCase();
  if(p.includes('sholat')){
    const kota = ambilKota(pesan, 'sholat');
    try {
      let r = await fetch(`https://aladhan.p.rapidapi.com/timingsByCity?city=${kota}&country=Indonesia&method=20`, { headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': 'aladhan.p.rapidapi.com' } });
      let d = await r.json(); let t = d.data.timings;
      return res.json({ balas: `🕌 Sholat ${kota} Bos: Subuh ${t.Fajr} | Dzuhur ${t.Dhuhr} | Ashar ${t.Asr} | Maghrib ${t.Maghrib} | Isya ${t.Isha}` });
    } catch(e){}
  }
  if(p.includes('cuaca')){
    const kota = ambilKota(pesan, 'cuaca');
    try {
      let r = await fetch(`https://weatherapi-com.p.rapidapi.com/current.json?q=${kota}`, { headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': 'weatherapi-com.p.rapidapi.com' } });
      let d = await r.json();
      return res.json({ balas: `🌤️ Cuaca ${kota} Bos: ${d.current.condition.text}, ${d.current.temp_c}°C, Kelembapan ${d.current.humidity}%` });
    } catch(e){}
  }
  if (process.env.GROQ_API_KEY) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + process.env.GROQ_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'openai/gpt-oss-120b', messages: [{ role: 'system', content: 'Kamu KING BANGCATS, bot gaul punya Catur K.A, pake Bos, 😹. Mood:' + (mood || 'netral') + '. Lokasi default user di Jakarta.' }, { role: 'user', content: pesan }], max_tokens: 500 })
      });
      const d = await r.json();
      if (d.choices && d.choices[0]) return res.json({ balas: d.choices[0].message.content });
    } catch (e) {}
  }
  if (p.includes('kenapa')) return res.json({ balas: 'Kenapa Bos? Ceritain yang lengkap Bos!' });
  if (p.includes('gimana')) return res.json({ balas: 'Gimana ya Bos? Sabar dulu Bos, ceritain dulu Bos!' });
  return res.json({ balas: 'Oalah gitu ya Bos? Terus gimana Bos? Ceritain lagi dong Bos!' });
});

app.post('/api/gambar', async (req, res) => {
  const prompt = req.body.prompt || 'kucing lucu pake mahkota';
  const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) + '?width=512&height=512&nologo=true';
  try { const r = await fetch(url); const buf = await r.arrayBuffer(); res.set('Content-Type', 'image/jpeg'); res.send(Buffer.from(buf)); } catch (e) { res.status(500).json({ error: 'Gagal' }); }
});

app.post('/api/stiker', async (req, res) => {
  const { image } = req.body;
  if (image) return res.json({ stiker: image.split(',')[1] });
  res.json({ stiker: '' });
});

app.post('/api/download', async (req, res) => {
  const { url, tipe } = req.body;
  if (!url) return res.json({ error: 'Link kosong Bos!' });
  const RAPID_KEY = process.env.RAPIDAPI_KEY;
  const RAPID_HOST = process.env.RAPIDAPI_HOST || 'tiktok-download-without-watermark.p.rapidapi.com';
  if (!RAPID_KEY) return res.json({ error: 'RAPIDAPI_KEY belum di set di server Bos!' });
  try {
    const r = await fetch('https://' + RAPID_HOST + '/api?url=' + encodeURIComponent(url), { method: 'GET', headers: { 'X-RapidAPI-Key': RAPID_KEY, 'X-RapidAPI-Host': RAPID_HOST } });
    const data = await r.json();
    let video = data.data?.play || data.data?.video || data.data?.wmplay || data.data?.hdplay || data.url || data.link || data.result || data.downloadUrl;
    if (!video) return res.json({ error: 'Link video gak ketemu Bos!', raw: data });
    return res.json({ links: [{ link: video, tipe: tipe || 'mp4' }] });
  } catch (e) { return res.json({ error: 'Gagal RapidAPI Bos! ' + e.message }); }
});

app.get('/api/stalk', async (req, res) => {
  const { username } = req.query;
  res.json({ username, info: 'https://instagram.com/' + username });
});

// --- BUAT VERCEL KAK, JANGAN APP.LISTEN LANGSUNG KAK! ---
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log('KING jalan ' + PORT));
}
module.exports = app;