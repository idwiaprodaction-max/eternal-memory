// Инициализация "БД"
const DB_KEY = 'eternal_memory_db';
const AUTH_KEY = 'eternal_memory_auth';

// Пробные данные (2-3 записи)
const sampleData = [
  { id: 'qr001', fio: 'Иванов Иван Иванович', birth: 1945, death: 2010, relation: 'Отец', location: '55.7558, 37.6173', details: 'Ветеран труда, заслуженный учитель.' },
  { id: 'qr002', fio: 'Петрова Анна Сергеевна', birth: 1932, death: 2021, relation: 'Бабушка', location: '59.9343, 30.3351', details: 'Хранительница семейных традиций, автор рукописных книг.' },
  { id: 'qr003', fio: 'Сидоров Михаил Петрович', birth: 1980, death: 2023, relation: 'Брат', location: '48.7160, 44.4762', details: 'Спортсмен, путешественник, основал благотворительный фонд.' }
];

function getDB() {
  const db = localStorage.getItem(DB_KEY);
  return db ? JSON.parse(db) : sampleData;
}
function saveDB(data) {
  localStorage.setItem(DB_KEY, JSON.stringify(data));
}
function getUser() {
  return JSON.parse(localStorage.getItem(AUTH_KEY) || '{"role":"guest","email":""}');
}
function setUser(role, email) {
  localStorage.setItem(AUTH_KEY, JSON.stringify({ role, email }));
  updateNav();
}

// Обновление шапки
function updateNav() {
  const user = getUser();
  const greeting = document.getElementById('userGreeting');
  const logout = document.getElementById('logoutBtn');
  const authButtons = document.querySelectorAll('nav button[onclick^="open"]');
  
  if (user.role !== 'guest') {
    greeting.textContent = `👤 ${user.role === 'admin' ? 'Админ' : 'Пользователь'}: ${user.email}`;
    greeting.classList.remove('hidden');
    logout.classList.remove('hidden');
    authButtons.forEach(b => b.classList.add('hidden'));
  } else {
    greeting.classList.add('hidden');
    logout.classList.add('hidden');
    authButtons.forEach(b => b.classList.remove('hidden'));
  }
}

// Модалки
function openModal(type) {
  document.getElementById(type + 'Modal').classList.remove('hidden');
}
function closeModal(type) {
  document.getElementById(type + 'Modal').classList.add('hidden');
}

// Авторизация
function login() {
  const email = document.getElementById('loginEmail').value;
  const pass = document.getElementById('loginPass').value;
  if (email === 'admin' && pass === 'admin123') {
    setUser('admin', email);
  } else if (email && pass) {
    setUser('user', email);
  } else {
    alert('Введите email и пароль');
    return;
  }
  closeModal('login');
  window.location.reload();
}
function register() {
  const email = document.getElementById('regEmail').value;
  if (email) { setUser('user', email); closeModal('register'); window.location.reload(); }
}
function logout() {
  localStorage.removeItem(AUTH_KEY);
  window.location.href = 'index.html';
}

// QR Сканер
let html5QrCode;
function startScanner() {
  const reader = document.getElementById('reader');
  reader.classList.remove('hidden');
  html5QrCode = new Html5Qrcode("reader");
  html5QrCode.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: 250 },
    (decodedText) => {
      // Ожидаем формат: https://ваш-сайт/profile.html?id=qr001 или просто id=qr001
      let id = decodedText;
      if (decodedText.includes('id=')) id = decodedText.split('id=')[1].split('&')[0];
      html5QrCode.stop().then(() => {
        reader.classList.add('hidden');
        window.location.href = `profile.html?id=${id}`;
      });
    },
    (error) => {}
  );
}

// Профиль
function loadProfile() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const db = getDB();
  const record = db.find(r => r.id === id);
  const user = getUser();
  const container = document.getElementById('profileContent');

  if (!record) {
    container.innerHTML = '<div class="loading">Запись не найдена</div>';
    return;
  }

  let html = `<div class="profile-block"><h2>${record.fio}</h2><p>Годы жизни: ${record.birth} – ${record.death}</p>`;
  if (user.role !== 'guest') {
    html += `<p><strong>Родство:</strong> ${record.relation}</p>`;
    html += `<div class="meta">
      <div><strong>🌳 Семейное древо</strong><br>Доступно для авторизованных</div>
      <div><strong>📍 Геолокация</strong><br>${record.location}</div>
      <div style="grid-column: 1 / -1;"><strong>📜 Подробности</strong><br>${record.details}</div>
    </div>`;
  }
  html += `</div>`;
  container.innerHTML = html;
}

// Админка
function renderAdminTable() {
  const db = getDB();
  const tbody = document.querySelector('#recordsTable tbody');
  tbody.innerHTML = '';
  db.forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.id}</td>
      <td>${r.fio}</td>
      <td>${r.birth}-${r.death}</td>
      <td>
        <button class="action" onclick="editRecord('${r.id}')">✏️</button>
        <button class="action" onclick="generateQR('${r.id}')">📱 QR</button>
        <button class="action del" onclick="deleteRecord('${r.id}')">🗑️</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function saveRecord() {
  const db = getDB();
  const editId = document.getElementById('editId').value || 'qr' + Date.now();
  const newRec = {
    id: editId,
    fio: document.getElementById('fio').value,
    birth: document.getElementById('birth').value,
    death: document.getElementById('death').value,
    relation: document.getElementById('relation').value,
    location: document.getElementById('location').value,
    details: document.getElementById('details').value
  };
  const idx = db.findIndex(r => r.id === editId);
  if (idx >= 0) db[idx] = newRec; else db.push(newRec);
  saveDB(db);
  renderAdminTable();
  resetForm();
}

function editRecord(id) {
  const db = getDB();
  const r = db.find(x => x.id === id);
  document.getElementById('editId').value = r.id;
  document.getElementById('fio').value = r.fio;
  document.getElementById('birth').value = r.birth;
  document.getElementById('death').value = r.death;
  document.getElementById('relation').value = r.relation;
  document.getElementById('location').value = r.location;
  document.getElementById('details').value = r.details;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteRecord(id) {
  if (!confirm('Удалить запись?')) return;
  const db = getDB().filter(r => r.id !== id);
  saveDB(db);
  renderAdminTable();
}

function resetForm() {
  document.querySelectorAll('.admin-form input, .admin-form textarea').forEach(i => i.value = '');
}

function generateQR(id) {
  const siteUrl = window.location.origin + window.location.pathname.replace('admin.html', '') + 'profile.html';
  const url = `${siteUrl}?id=${id}`;
  const modal = document.getElementById('qrModal');
  const container = document.getElementById('qrContainer');
  container.innerHTML = '';
  new QRCode(container, { text: url, width: 200, height: 200 });
  modal.classList.remove('hidden');
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
  updateNav();
  if (window.location.pathname.includes('profile.html')) loadProfile();
  if (window.location.pathname.includes('admin.html')) {
    const user = getUser();
    if (user.role !== 'admin') {
      alert('Доступ только для администратора');
      window.location.href = 'index.html';
      return;
    }
    renderAdminTable();
  }
});