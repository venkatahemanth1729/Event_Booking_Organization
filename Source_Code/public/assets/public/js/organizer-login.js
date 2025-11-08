async function loginOrganizer() {
      const email = document.getElementById("organizerEmail").value;
      const password = document.getElementById("organizerPassword").value;
      const errorMsg = document.getElementById("errorMsg");

      if (!email || !password) {
        errorMsg.textContent = "Please fill in all fields.";
        return;
      }

      try {
          // Prevent logging in while another role is active
          const existingAdmin = localStorage.getItem('adminToken');
          const existingOrganizer = localStorage.getItem('organizerToken');
          const existingUser = localStorage.getItem('userToken');
          if (existingUser || existingAdmin) {
            errorMsg.textContent = 'Please logout from user/admin account before logging in as organizer.';
            return;
          }

          const response = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, role: "organizer" })
        });
        const data = await response.json();

        if (response.ok && data.token) {
          localStorage.setItem("organizerToken", data.token);
          alert("Login successful!");
          window.location.href = "/dashboard_organizer";
        } else {
          errorMsg.textContent = data.message || "Invalid credentials!";
        }
      } catch (err) {
        console.error(err);
        errorMsg.textContent = "Server error. Please try again.";
      }
    }

    // Auto-fill demo credentials for testing
    document.addEventListener('DOMContentLoaded', function() {
      document.getElementById('organizerEmail').value = 'organizer@eventease.com';
      document.getElementById('organizerPassword').value = 'organizer123';
    });