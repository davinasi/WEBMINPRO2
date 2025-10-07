// ======= App JS untuk peta interaktif =======

// Koordinat pusat Samarinda
const center = [-0.5022, 117.1536];

// Contoh data toko (pakai data SIG kamu nanti — format sama)
const stores = [
  { id: 1, name: "Beauty Glow Ulu", kec: "Samarinda Ulu", lat: -0.506, lng: 117.132, alamat: "Jl. Lambung Mangkurat No.23" },
  { id: 2, name: "LovelySkin Ilir", kec: "Samarinda Ilir", lat: -0.495, lng: 117.157, alamat: "Jl. Gajah Mada No.5" },
  { id: 3, name: "Kirana Beauty Seberang", kec: "Samarinda Seberang", lat: -0.518, lng: 117.128, alamat: "Jl. Pahlawan No.12" },
  { id: 4, name: "Bloom SkinCare Kunjang", kec: "Sungai Kunjang", lat: -0.487, lng: 117.165, alamat: "Jl. PM Noor No.8" },
  { id: 5, name: "Chérie Beauty Kota", kec: "Samarinda Kota", lat: -0.492, lng: 117.155, alamat: "Jl. Diponegoro No.4" },
  // tambahkan data SIGmu di sini...
];

// Inisialisasi peta
const map = L.map('map', { zoomControl: true }).setView(center, 12);

// Tile layer (OSM)
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '',
  maxZoom: 19
}).addTo(map);

// Marker cluster group
const markersCluster = L.markerClusterGroup({
  spiderfyOnMaxZoom: true,
  showCoverageOnHover: false,
  maxClusterRadius: 50
});
map.addLayer(markersCluster);

// utility: buat icon div dengan warna pastel
function createIcon() {
  const div = document.createElement('div');
  div.className = 'custom-marker';
  div.style.background = 'linear-gradient(180deg, #f8c6d8, #f2a2c0)';
  div.innerHTML = '<div class="pin"></div>';
  return L.divIcon({
    html: div.outerHTML,
    className: '',
    iconSize: [34,34],
    iconAnchor: [17,34],
    popupAnchor: [0,-34]
  });
}

// Buat marker untuk setiap toko
let markerList = []; // simpan reference
function buildMarkers(list) {
  markersCluster.clearLayers();
  markerList = [];

  list.forEach(s => {
    const m = L.marker([s.lat, s.lng], { icon: createIcon(), title: s.name });
    const content = `
      <div style="font-weight:700;color:#d45a8c">${s.name}</div>
      <div style="font-size:13px;margin-top:6px">${s.alamat}</div>
      <div style="margin-top:8px"><a href="https://www.google.com/maps?q=${s.lat},${s.lng}" target="_blank" style="color:#d45a8c;text-decoration:none">📍 Buka di Google Maps</a></div>
    `;
    m.bindPopup(content, { minWidth: 180, maxWidth: 220 });
    m.store = s; // referensi data
    markersCluster.addLayer(m);
    markerList.push(m);
  });
}

// Inisialisasi marker awal (semua)
buildMarkers(stores);

// ------- Sidebar controls ------- //
const kecSet = [...new Set(stores.map(s => s.kec))].sort();
const kecListEl = document.getElementById('kecamatanList');

// buat checkbox kecamatan
kecSet.forEach(k => {
  const id = 'kec-' + k.replace(/\s+/g,'-');
  const wrapper = document.createElement('label');
  wrapper.innerHTML = `<input type="checkbox" value="${k}" checked /> ${k}`;
  kecListEl.appendChild(wrapper);
});

// tombol show: filter berdasarkan checkbox
document.getElementById('btnShow').addEventListener('click', () => {
  const checked = Array.from(kecListEl.querySelectorAll('input[type=checkbox]:checked')).map(i => i.value);
  const filtered = stores.filter(s => checked.includes(s.kec));
  buildMarkers(filtered);
  if (filtered.length > 0) {
    const group = L.featureGroup(markerList);
    map.fitBounds(group.getBounds().pad(0.2));
  }
});

// tombol fit all
document.getElementById('btnFit').addEventListener('click', () => {
  const group = L.featureGroup(markerList);
  if (markerList.length) map.fitBounds(group.getBounds().pad(0.2));
});

// search sederhana
document.getElementById('btnSearch').addEventListener('click', () => {
  const q = document.getElementById('search').value.trim().toLowerCase();
  if (!q) return alert('Masukkan kata kunci pencarian.');
  const found = stores.filter(s => s.name.toLowerCase().includes(q));
  if (found.length === 0) return alert('Tidak ditemukan toko dengan nama tersebut.');
  buildMarkers(found);
  // buka popup pada yang pertama
  setTimeout(() => {
    if (markerList[0]) {
      markerList[0].openPopup();
      map.setView(markerList[0].getLatLng(), 15, { animate: true });
    }
  }, 300);
});

// clear search
document.getElementById('btnClearSearch').addEventListener('click', () => {
  document.getElementById('search').value = '';
  buildMarkers(stores);
});

// locate user
document.getElementById('btnLocate').addEventListener('click', () => {
  if (!navigator.geolocation) return alert('Geolocation tidak didukung browser Anda.');
  navigator.geolocation.getCurrentPosition(pos => {
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    const marker = L.circleMarker([lat, lng], { radius: 8, fillColor:'#d45a8c', color:'#fff', weight:2, fillOpacity:0.9 }).addTo(map);
    marker.bindPopup('Lokasiku').openPopup();
    map.setView([lat,lng], 15);
    setTimeout(()=> map.removeLayer(marker), 12000); // hapus marker sementara
  }, err => {
    alert('Gagal mendapatkan lokasi: ' + err.message);
  }, { enableHighAccuracy:true, timeout:10000 });
});

// buka popup saat klik cluster - contoh interaksi tambahan
markersCluster.on('clusterclick', function (a) {
  // zoom sedikit lebih dekat secara animasi
  map.flyTo(a.latlng, Math.min(map.getZoom() + 2, 17), { duration: 0.6 });
});
