async function loginAdmin() {
      const email = document.getElementById("adminEmail").value;
      const password = document.getElementById("adminPassword").value;
      const errorMsg = document.getElementById("errorMsg");
      const successMsg = document.getElementById("successMsg");

      // Clear messages
      errorMsg.textContent = "";
      successMsg.textContent = "";

      if (!email || !password) {
        errorMsg.textContent = "Please fill in all fields.";
        return;
      }

      try {
        console.log("Attempting login...");
        
        const response = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, role: "admin" })
        });
        
        const data = await response.json();
        console.log("Login response:", data);

        if (response.ok && data.success === true) {
          // Store the token
          localStorage.setItem("adminToken", data.token);
          successMsg.textContent = "Login successful! Redirecting...";
          
          // Wait a moment then redirect
          setTimeout(() => {
            window.location.href = "admin_panel.html";
          }, 1000);
          
        } else {
          errorMsg.textContent = data.message || "Login failed! Please check your credentials.";
        }
      } catch (err) {
        console.error("Login error:", err);
        errorMsg.textContent = "Server error. Please try again.";
      }
    }

    // Auto-fill demo credentials for testing
    document.addEventListener('DOMContentLoaded', function() {
      document.getElementById('adminEmail').value = 'admin@eventease.com';
      document.getElementById('adminPassword').value = 'admin123';
    });