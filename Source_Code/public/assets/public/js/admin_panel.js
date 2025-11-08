// Check admin authentication
    function checkAdminAuth() {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        alert('Please login as admin first!');
        window.location.href = 'admin-login.html';
        return;
      }
      loadAdminPanel();
    }

    function logout() {
      localStorage.removeItem('adminToken');
      alert("Logged out successfully!");
      window.location.href = 'admin-login.html';
    }

    async function loadAdminPanel() {
      try {
        const token = localStorage.getItem('adminToken');
        if (!token) {
          window.location.href = 'admin-login.html';
          return;
        }

        const [eventsRes, usersRes, orgRes] = await Promise.all([
          fetch('/api/admin/events', {
            headers: { 'Authorization': 'Bearer ' + token }
          }),
          fetch('/api/admin/users', {
            headers: { 'Authorization': 'Bearer ' + token }
          }),
          fetch('/api/admin/organizers', {
            headers: { 'Authorization': 'Bearer ' + token }
          })
        ]);

        // Check if any request failed due to authentication
        if (eventsRes.status === 401 || usersRes.status === 401 || orgRes.status === 401) {
          localStorage.removeItem('adminToken');
          alert('Session expired. Please login again.');
          window.location.href = 'admin-login.html';
          return;
        }

        const events = await eventsRes.json();
        const users = await usersRes.json();
        const organizers = await orgRes.json();

        renderEvents(events);
        renderUsers(users);
        renderOrganizers(organizers);
      } catch (err) {
        console.error(err);
        alert("Error loading admin data.");
      }
    }

    function renderEvents(events) {
      const tbody = document.querySelector('#pendingEventsTable tbody');
      tbody.innerHTML = '';
      
      if (!events || events.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8">No events found</td></tr>';
        return;
      }

      events.forEach(e => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td><img src="${e.image_path || 'images/default-event.jpg'}" width="60" height="40" style="border-radius:5px;object-fit:cover;"></td>
          <td>${e.title}</td>
          <td>${e.category || e.description}</td>
          <td>${e.city}</td>
          <td>${new Date(e.date).toLocaleDateString()}</td>
          <td>₹${e.price}</td>
          <td class="status-${e.status}">${e.status.toUpperCase()}</td>
          <td>
            ${e.status === 'pending' ? `<button class="action approve" onclick="approveEvent(${e.id})">Approve</button>` : ''}
            <button class="action" onclick="deleteEvent(${e.id})">Delete</button>
          </td>`;
        tbody.appendChild(row);
      });
    }

    function renderUsers(users) {
      const tbody = document.querySelector('#userTable tbody');
      tbody.innerHTML = '';
      
      if (!users || users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4">No users found</td></tr>';
        return;
      }

      users.forEach(u => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${u.id}</td><td>${u.name}</td><td>${u.email}</td><td>${u.role}</td>`;
        tbody.appendChild(row);
      });
    }

    function renderOrganizers(orgs) {
      const tbody = document.querySelector('#organizerTable tbody');
      tbody.innerHTML = '';
      
      if (!orgs || orgs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4">No organizers found</td></tr>';
        return;
      }

      orgs.forEach(o => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${o.id}</td><td>${o.name}</td><td>${o.email}</td><td>Active</td>`;
        tbody.appendChild(row);
      });
    }

    async function approveEvent(id) {
      const token = localStorage.getItem('adminToken');
      try {
        const response = await fetch('/api/admin/approve', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token
          },
          body: JSON.stringify({ id })
        });

        if (response.ok) {
          alert("Event approved!");
          loadAdminPanel();
        } else {
          const error = await response.json();
          alert(error.message || "Error approving event");
        }
      } catch (err) {
        console.error(err);
        alert("Error approving event");
      }
    }

    async function deleteEvent(id) {
      const token = localStorage.getItem('adminToken');
      if (!confirm('Are you sure you want to delete this event?')) {
        return;
      }

      try {
        const response = await fetch(`/api/admin/events/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': 'Bearer ' + token }
        });

        if (response.ok) {
          alert("Event deleted!");
          loadAdminPanel();
        } else {
          const error = await response.json();
          alert(error.message || "Error deleting event");
        }
      } catch (err) {
        console.error(err);
        alert("Error deleting event");
      }
    }

    document.getElementById('adminAddEventForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = localStorage.getItem('adminToken');
      
      const formData = new FormData();
      formData.append('title', document.getElementById('eventTitle').value);
      formData.append('description', document.getElementById('eventCategory').value);
      formData.append('location', document.getElementById('eventCity').value);
      formData.append('city', document.getElementById('eventCity').value);
      formData.append('date', document.getElementById('eventDate').value);
      formData.append('seats', document.getElementById('eventPrice').value);
      
      const imageFile = document.getElementById('eventImage').files[0];
      if (imageFile) {
        formData.append('image', imageFile);
      }

      try {
        const response = await fetch('/api/admin/events', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + token },
          body: formData
        });

        if (response.ok) {
          alert("Event added successfully!");
          document.getElementById('adminAddEventForm').reset();
          loadAdminPanel();
        } else {
          const error = await response.json();
          alert(error.message || "Error adding event");
        }
      } catch (err) {
        console.error(err);
        alert("Error adding event");
      }
    });