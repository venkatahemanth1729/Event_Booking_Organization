
function checkUserAuth() {
      const token = localStorage.getItem('userToken');
      if (!token) {
        alert('Please login first!');
        window.location.href = 'login.html';
      }
    }

async function loadMyTickets() {
  const container = document.getElementById("ticketsContainer");
  const token = localStorage.getItem('userToken');

  if (!token) {
    container.innerHTML = "<p style='color:red;text-align:center;'>Please login to view tickets.</p>";
    return;
  }

  container.innerHTML = "<p>Loading your tickets...</p>";

  try {
    const res = await fetch('/api/my-tickets', {
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      }
    });
    const data = await res.json();
    if (!data.success) {
      container.innerHTML = "<p style='color:red;text-align:center;'>"+(data.message||'Failed to load tickets')+"</p>";
      return;
    }
    const bookings = data.bookings;
    if (!bookings || bookings.length === 0) {
      container.innerHTML = "<p style='text-align:center;'>You have no bookings yet.</p>";
      return;
    }

    container.innerHTML = '';
    bookings.forEach(ticket => {
      const card = document.createElement('div');
      card.className = "ticket-card";
      card.innerHTML = `
        <img src="${ticket.image_path || 'assets/public/images/default-event.jpg'}" alt="Event" />
        <div class="ticket-info">
          <h3>${ticket.title}</h3>
          <p><strong>Date:</strong> ${ticket.date}</p>
          <p><strong>Location:</strong> ${ticket.location}</p>
          <p><strong>Price:</strong> ₹${ticket.price || ''}</p>
          <p><strong>Ticket ID:</strong> <code>${ticket.ticket_id}</code></p>
          <p class="small">Booked on: ${ticket.created_at}</p>
          <div style="margin-top:8px;">
            <button class="cancel-btn" onclick="cancelTicket(${ticket.booking_id})">Cancel Ticket</button>
          </div>
        </div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    container.innerHTML = "<p style='color:red;text-align:center;'>Failed to load tickets.</p>";
  }
}


async function cancelTicket(ticketId) {
  if (!confirm('Are you sure you want to cancel this ticket? This will delete the booking.')) return;
  const token = localStorage.getItem('userToken');
  try {
    const res = await fetch(`/api/cancel_ticket/${ticketId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
      }
    });
    const data = await res.json();
    if (!data.success) {
      alert(data.message || 'Failed to cancel ticket.');
      return;
    }
    alert('Ticket cancelled successfully.');
    // Reload tickets
    loadMyTickets();
  } catch (err) {
    console.error(err);
    alert('Error cancelling ticket.');
  }
}
