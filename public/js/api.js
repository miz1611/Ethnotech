// API Helper — shared utilities for all frontend pages
const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const u = localStorage.getItem('user');
  return u ? JSON.parse(u) : null;
}

function setAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

function isLoggedIn() {
  return !!getToken();
}

function isAdmin() {
  const u = getUser();
  return u && u.role === 'admin';
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
}

function showToast(message, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(5 - full - half);
}

// Navbar rendering
function renderNavbar() {
  const user = getUser();
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  let links = '';
  if (user) {
    links = `
      <a href="/index.html">Destinations</a>
      <a href="/my-bookings.html">My Bookings</a>
      ${user.role === 'admin' ? '<a href="/admin.html">Admin</a>' : ''}
      <div class="nav-user">
        <div class="avatar">${user.name.charAt(0).toUpperCase()}</div>
        <span>${user.name}</span>
      </div>
      <a href="#" onclick="logout()" style="color:var(--danger)">Logout</a>
    `;
  } else {
    links = `
      <a href="/index.html">Destinations</a>
      <a href="/login.html" class="btn-nav">Sign In</a>
    `;
  }
  nav.innerHTML = links;
}

function logout() {
  clearAuth();
  window.location.href = '/login.html';
}

// Highlight active nav link
function setActiveNav() {
  const path = window.location.pathname;
  document.querySelectorAll('#main-nav a').forEach(a => {
    if (a.getAttribute('href') === path) a.classList.add('active');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  setActiveNav();
});
