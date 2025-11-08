// Global variables
let allEvents = [];
let currentFilter = 'all';

function toggleMenu() {
  const sideMenu = document.getElementById('sideMenu');
  const menuOverlay = document.getElementById('menuOverlay');
  const isOpen = sideMenu.classList.contains('open');
  
  if (isOpen) {
    sideMenu.classList.remove('open');
    menuOverlay.classList.remove('active');
  } else {
    sideMenu.classList.add('open');
    menuOverlay.classList.add('active');
  }
}

function checkLoginStatus() {
  const userToken = localStorage.getItem('userToken');
  const organizerToken = localStorage.getItem('organizerToken');
  const adminToken = localStorage.getItem('adminToken');
  
  const authButtons = document.getElementById('authButtons');
  const userInfo = document.getElementById('userInfo');
  const linkAdmin = document.getElementById('linkAdminLogin');
  const linkOrg = document.getElementById('linkOrganizerLogin');
  
  if (userToken || organizerToken || adminToken) {
    authButtons.style.display = 'none';
    userInfo.style.display = 'block';
    
    if (userToken) {
      const userData = JSON.parse(localStorage.getItem('userData') || '{}');
      document.getElementById('userName').textContent = `Welcome, ${userData.name || 'User'}`;
    } else if (organizerToken) {
      document.getElementById('userName').textContent = 'Organizer Mode';
    } else if (adminToken) {
      document.getElementById('userName').textContent = 'Admin Mode';
    }
  } else {
    authButtons.style.display = 'block';
    userInfo.style.display = 'none';
  }

  // Hide admin/organizer links when logged in as regular user
  if (linkAdmin) linkAdmin.style.display = (userToken ? 'none' : 'block');
  if (linkOrg) linkOrg.style.display = (userToken ? 'none' : 'block');
}

function logout() {
  localStorage.removeItem('userToken');
  localStorage.removeItem('organizerToken');
  localStorage.removeItem('adminToken');
  localStorage.removeItem('userData');
  window.location.href = 'index.html';
}

async function loadEvents() {
  const container = document.getElementById('eventsContainer');
  container.innerHTML = '<div class="loading">Loading events...</div>';
  
  try {
    const response = await fetch('/api/events');
    if (!response.ok) {
      throw new Error('Failed to fetch events');
    }
    const events = await response.json();
    
    allEvents = events;
    
    if (!events || events.length === 0) {
      container.innerHTML = '<div class="no-events">No events available at the moment. Check back later!</div>';
      return;
    }
    
    renderEvents(events);
    
  } catch (error) {
    console.error('Error loading events:', error);
    container.innerHTML = '<div class="error">Error loading events. Please try again later.</div>';
  }
}

function renderEvents(events) {
  const container = document.getElementById('eventsContainer');
  
  if (!events || events.length === 0) {
    container.innerHTML = '<div class="no-events">No events match your search criteria.</div>';
    return;
  }
  
  container.innerHTML = events.map(event => `
    <div class="event-card" onclick="viewEventDetails(${event.id})">
      <img src="${event.image_path || 'images/default-event.jpg'}" alt="${event.title}" onerror="this.src='images/default-event.jpg'">
      <div class="event-info">
        <h3>${event.title}</h3>
        <p>${event.description || ''}</p>
        <div class="event-meta-row">
          <div class="event-meta">${event.location || ''}${event.city ? ', ' + event.city : ''}</div>
          <div class="event-meta">${event.date ? new Date(event.date).toLocaleDateString() : ''} • ₹${event.price || 'Free'}</div>
        </div>
      </div>
    </div>
  `).join('');
}

function viewEventDetails(eventId) {
  window.location.href = `event_detail.html?id=${eventId}`;
}

function filterEvents(category) {
  currentFilter = category;
  let filteredEvents = allEvents;
  
  if (category !== 'all') {
    filteredEvents = allEvents.filter(event => 
      event.category === category || event.description === category
    );
  }
  
  // Apply city filter if selected
  const cityFilter = document.getElementById('cityFilter').value;
  if (cityFilter) {
    filteredEvents = filteredEvents.filter(event => 
      event.city === cityFilter
    );
  }
  
  // Apply search filter if any
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  if (searchTerm) {
    filteredEvents = filteredEvents.filter(event => 
      event.title.toLowerCase().includes(searchTerm) ||
      event.location.toLowerCase().includes(searchTerm) ||
      (event.category && event.category.toLowerCase().includes(searchTerm)) ||
      event.city.toLowerCase().includes(searchTerm)
    );
  }
  
  renderEvents(filteredEvents);
}

function handleSearch() {
  filterEvents(currentFilter);
}

function handleCityFilter() {
  filterEvents(currentFilter);
}

// Close menu when clicking outside
document.addEventListener('click', function(event) {
  const sideMenu = document.getElementById('sideMenu');
  const menuIcon = document.querySelector('.menu-icon');
  const menuOverlay = document.getElementById('menuOverlay');
  
  if (sideMenu.classList.contains('open') && 
      !sideMenu.contains(event.target) && 
      !menuIcon.contains(event.target)) {
    toggleMenu();
  }
});

// Close menu with Escape key
document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape') {
    const sideMenu = document.getElementById('sideMenu');
    if (sideMenu.classList.contains('open')) {
      toggleMenu();
    }
  }
});

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
  checkLoginStatus();
  loadEvents();
  
  // Add event listeners for search and filter
  document.getElementById('searchInput').addEventListener('input', handleSearch);
  document.getElementById('cityFilter').addEventListener('change', handleCityFilter);
});