document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const role = document.getElementById('role').value;
      const errorMsg = document.getElementById('errorMsg');

      try {
          // Prevent logging in while another role is active
          const existingAdmin = localStorage.getItem('adminToken');
          const existingOrganizer = localStorage.getItem('organizerToken');
          const existingUser = localStorage.getItem('userToken');
          if (role === 'user' && (existingOrganizer || existingAdmin)) {
            errorMsg.textContent = 'Please logout from organizer/admin account before logging in as user.';
            return;
          }
          if (role === 'organizer' && (existingUser || existingAdmin)) {
            errorMsg.textContent = 'Please logout from user/admin account before logging in as organizer.';
            return;
          }
          if (role === 'admin' && (existingUser || existingOrganizer)) {
            errorMsg.textContent = 'Please logout from user/organizer account before logging in as admin.';
            return;
          }

          const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, role })
        });
        const data = await res.json();
        
        if (data.success) {
          // Store token based on role
          if (role === 'admin') {
            localStorage.setItem('adminToken', data.token);
            // honor afterLoginRedirect only for user role, otherwise go to admin panel
            window.location.href = 'admin_panel.html';
          } else if (role === 'organizer') {
            localStorage.setItem('organizerToken', data.token);
            window.location.href = 'dashboard_organizer.html';
          } else {
            localStorage.setItem('userToken', data.token);
            localStorage.setItem('userData', JSON.stringify(data.user));
            // If user was redirected to login while trying to book, send them back
            const redirect = localStorage.getItem('afterLoginRedirect');
            if (redirect) {
              localStorage.removeItem('afterLoginRedirect');
              window.location.href = redirect;
            } else {
              window.location.href = 'index.html';
            }
          }
        } else {
          errorMsg.textContent = data.message || 'Invalid credentials!';
        }
      } catch (err) {
        console.error(err);
        errorMsg.textContent = 'Server error! Please try again.';
      }
    });

    // Auto-fill demo credentials for testing
    document.addEventListener('DOMContentLoaded', function() {
      document.getElementById('email').value = 'admin@eventease.com';
      document.getElementById('password').value = 'admin123';
    });