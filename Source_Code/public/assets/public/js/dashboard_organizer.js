// Check organizer login before allowing dashboard access
    function checkOrganizerLogin() {
      const token = localStorage.getItem("organizerToken");
      if (!token) {
        alert("Please log in as Organizer first!");
        window.location.href = "organizer-login.html";
      }
    }

    // Logout
    function logout() {
      localStorage.removeItem("organizerToken");
      window.location.href = "/";
    }

    // Submit event
    document.getElementById("organizerAddEventForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const formData = new FormData();
      formData.append("title", document.getElementById("eventTitle").value);
      formData.append("description", document.getElementById("eventDescription").value);
      formData.append("date", document.getElementById("eventDate").value);
      formData.append("location", document.getElementById("eventLocation").value);
      formData.append("seats", document.getElementById("eventPrice").value);
      formData.append("category", document.getElementById("eventCategory").value);
      formData.append("city", document.getElementById("eventCity").value);
      
      const imageFile = document.getElementById("eventImage").files[0];
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const token = localStorage.getItem("organizerToken");
      try {
        const res = await fetch("/api/organizer/events", {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
          body: formData,
        });

        const data = await res.json();
        if (res.ok) {
          alert("Event submitted for approval!");
          document.getElementById("organizerAddEventForm").reset();
        } else {
          document.getElementById("errorMsg").textContent = data.message || "Error adding event.";
        }
      } catch (err) {
        console.error(err);
        document.getElementById("errorMsg").textContent = "Server error. Please try again.";
      }
    });

    // Auto-fill demo credentials for testing
    document.addEventListener('DOMContentLoaded', function() {
      document.getElementById('eventTitle').value = 'Sample Event';
      document.getElementById('eventDescription').value = 'This is a sample event description';
      document.getElementById('eventDate').value = '2024-12-31';
      document.getElementById('eventTime').value = '19:00';
      document.getElementById('eventLocation').value = 'Convention Center';
      document.getElementById('eventPrice').value = '500';
      document.getElementById('eventCategory').value = 'Concert';
      document.getElementById('eventCity').value = 'Hyderabad';
    });