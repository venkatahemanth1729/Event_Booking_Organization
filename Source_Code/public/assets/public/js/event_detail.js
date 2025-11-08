
async function loadEventDetails() {
  const urlParams = new URLSearchParams(window.location.search);
  const eventId = urlParams.get('id');
  const container = document.getElementById('eventDetailContainer');

  if (!eventId) {
    container.innerHTML = '<p>Event not found</p>';
    return;
  }

  try {
    const response = await fetch(`/api/events/${eventId}`);
    if (!response.ok) {
      container.innerHTML = '<p>Failed to load event.</p>';
      return;
    }
    const event = await response.json();

    container.innerHTML = `
      <div class="event-detail-card">
        <img src="${event.image_path || 'assets/public/images/default-event.jpg'}" alt="${event.title}" class="event-image"/>
        <div class="event-meta">
          <h2>${event.title}</h2>
          <p class="cat">${event.category || ''} • ${event.city || ''}</p>
          <p>${event.description || ''}</p>
          <p><strong>Date:</strong> ${event.date} ${event.time || ''}</p>
          <p><strong>Location:</strong> ${event.location}</p>
          <p><strong>Price:</strong> ₹${event.price || ''}</p>
          <div id="bookingArea"></div>
        </div>
      </div>
    `;

    // Show Book Now button for logged-in users
    const token = localStorage.getItem('userToken');
    const bookingArea = document.getElementById('bookingArea');
    if (token) {
      bookingArea.innerHTML = '<button id="bookNowBtn" class="btn">Book Now</button>';
      document.getElementById('bookNowBtn').addEventListener('click', () => bookTicket(event.id));
    } else {
      bookingArea.innerHTML = '<button id="loginToBookBtn" class="btn">Login to Book</button>';
      document.getElementById('loginToBookBtn').addEventListener('click', () => {
        // Save where to return after login
        localStorage.setItem('afterLoginRedirect', window.location.pathname + window.location.search);
        window.location.href = 'login.html';
      });
    }
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p>Error loading event.</p>';
  }
}

async function bookTicket(eventId) {
  const token = localStorage.getItem('userToken');
  if (!token) {
    alert('Please login to book.');
    window.location.href = 'login.html';
    return;
  }

  try {
    const res = await fetch('/api/book', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ event_id: eventId })
    });
    const data = await res.json();
    if (res.ok && data.success) {
      alert('Ticket booked successfully! Ticket ID: ' + data.ticket_id);
      window.location.href = 'my_tickets.html';
    } else {
      alert(data.message || 'Failed to book ticket.');
    }
  } catch (err) {
    console.error(err);
    alert('Error booking ticket.');
  }
}

// Run on load
document.addEventListener('DOMContentLoaded', loadEventDetails);
