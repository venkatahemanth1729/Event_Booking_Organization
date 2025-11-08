const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cors = require('cors');
const db = require('./database');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'eventease-secret-key-2024';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const eventsDir = path.join(__dirname, 'uploads', 'events');
        if (!fs.existsSync(eventsDir)) {
            fs.mkdirSync(eventsDir, { recursive: true });
        }
        cb(null, eventsDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype && file.mimetype.startsWith('image/')) cb(null, true);
        else cb(new Error('Only image files are allowed!'));
    },
    limits: { fileSize: 5 * 1024 * 1024 }
});

// Authentication middleware (JWT)
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Access token required' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: 'Invalid token' });
        req.user = user;
        next();
    });
};

// -------- Routes --------

// User Registration
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password, role = 'user' } = req.body;
        if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });

        db.get('SELECT id FROM users WHERE email = ?', [email], async (err, row) => {
            if (err) return res.status(500).json({ message: 'Database error' });
            if (row) return res.status(400).json({ message: 'User already exists' });

            const hashedPassword = await bcrypt.hash(password, 10);
            db.run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [name, email, hashedPassword, role], function (err) {
                if (err) return res.status(500).json({ message: 'Error creating user' });
                res.status(201).json({ message: 'Registration successful', userId: this.lastID });
            });
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password, role } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

        db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
            if (err) return res.status(500).json({ message: 'Database error' });
            if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });
            if (role && user.role !== role) return res.status(401).json({ success: false, message: 'Invalid role' });

            const validPassword = await bcrypt.compare(password, user.password);
            if (!validPassword) return res.status(401).json({ success: false, message: 'Invalid credentials' });

            const token = jwt.sign({ userId: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
            res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Public: list approved events
app.get('/api/events', (req, res) => {
    const { category, city, search } = req.query;
    let query = `SELECT e.*, u.name as organizer_name FROM events e LEFT JOIN users u ON e.added_by = u.id WHERE e.status = 'approved'`;
    const params = [];
    if (category && category !== 'all') { query += ' AND e.category = ?'; params.push(category); }
    if (city && city !== 'all') { query += ' AND e.city = ?'; params.push(city); }
    if (search) { query += ' AND (e.title LIKE ? OR e.description LIKE ? OR e.location LIKE ? OR e.city LIKE ?)'; const s = `%${search}%`; params.push(s, s, s, s); }
    query += ' ORDER BY e.date ASC, e.time ASC';

    db.all(query, params, (err, events) => {
        if (err) return res.status(500).json({ message: 'Error fetching events' });
        res.json(events);
    });
});

// Public: single event
app.get('/api/events/:id', (req, res) => {
    const eventId = req.params.id;
    db.get(`SELECT e.*, u.name as organizer_name FROM events e LEFT JOIN users u ON e.added_by = u.id WHERE e.id = ? AND e.status = 'approved'`, [eventId], (err, event) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        if (!event) return res.status(404).json({ message: 'Event not found' });
        res.json(event);
    });
});

// Organizer: submit event (pending)
app.post('/api/organizer/events', authenticateToken, upload.single('image'), (req, res) => {
    const user = req.user;
    if (user.role !== 'organizer') return res.status(403).json({ message: 'Access denied. Organizer role required.' });

    const { title, description, date, location, seats, category, city } = req.body;
    const imagePath = req.file ? `/uploads/events/${req.file.filename}` : '/images/default-event.jpg';

    db.run(`INSERT INTO events (title, description, category, location, city, date, price, image_path, status, added_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [title, description, category, location, city, date, seats, imagePath, user.userId || user.id || user.userId], function (err) {
            if (err) return res.status(500).json({ message: 'Error adding event' });
            res.json({ message: 'Event submitted for admin approval', eventId: this.lastID });
        });
});

// Admin: list all events
app.get('/api/admin/events', authenticateToken, (req, res) => {
    const user = req.user; if (user.role !== 'admin') return res.status(403).json({ message: 'Access denied' });
    db.all(`SELECT e.*, u.name as organizer_name FROM events e LEFT JOIN users u ON e.added_by = u.id ORDER BY e.status, e.created_at DESC`, (err, events) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        res.json(events);
    });
});

// Admin: approve event
app.post('/api/admin/approve', authenticateToken, (req, res) => {
    const user = req.user; if (user.role !== 'admin') return res.status(403).json({ message: 'Access denied' });
    const { id } = req.body;
    db.run('UPDATE events SET status = ? WHERE id = ?', ['approved', id], function (err) {
        if (err) return res.status(500).json({ message: 'Database error' });
        if (this.changes === 0) return res.status(404).json({ message: 'Event not found' });
        res.json({ message: 'Event approved successfully' });
    });
});

// Admin: delete event
app.delete('/api/admin/events/:id', authenticateToken, (req, res) => {
    const user = req.user;
    if (user.role !== 'admin') return res.status(403).json({ message: 'Access denied' });

    const eventId = req.params.id;
    // get event first to remove image file if present
    db.get('SELECT image_path FROM events WHERE id = ?', [eventId], (err, row) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        if (!row) return res.status(404).json({ message: 'Event not found' });

        const imagePath = row.image_path;
        db.run('DELETE FROM events WHERE id = ?', [eventId], function (delErr) {
            if (delErr) return res.status(500).json({ message: 'Error deleting event' });

            // optionally delete related bookings
            db.run('DELETE FROM bookings WHERE event_id = ?', [eventId], function () {
                // best-effort; ignore errors
                // remove image file if it's under uploads
                try {
                    if (imagePath && imagePath.startsWith('/uploads')) {
                        const fullPath = path.join(__dirname, imagePath);
                        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
                    }
                } catch (fsErr) {
                    console.warn('Failed to remove event image:', fsErr);
                }

                res.json({ message: 'Event deleted successfully' });
            });
        });
    });
});

// Admin: add event directly
app.post('/api/admin/events', authenticateToken, upload.single('image'), (req, res) => {
    const user = req.user; if (user.role !== 'admin') return res.status(403).json({ message: 'Access denied' });
    const { title, description, category, location, city, date, seats } = req.body;
    const imagePath = req.file ? `/uploads/events/${req.file.filename}` : '/images/default-event.jpg';
    db.run(`INSERT INTO events (title, description, category, location, city, date, price, image_path, status, added_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?)`,
        [title, description, category, location, city, date, seats, imagePath, user.userId || user.id || user.userId], function (err) {
            if (err) return res.status(500).json({ message: 'Error adding event' });
            res.json({ message: 'Event added successfully', eventId: this.lastID });
        });
});

// Admin: get users and organizers
app.get('/api/admin/users', authenticateToken, (req, res) => {
    const user = req.user; if (user.role !== 'admin') return res.status(403).json({ message: 'Access denied' });
    db.all('SELECT id, name, email, role, created_at FROM users WHERE role = "user"', (err, users) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        res.json(users);
    });
});
app.get('/api/admin/organizers', authenticateToken, (req, res) => {
    const user = req.user; if (user.role !== 'admin') return res.status(403).json({ message: 'Access denied' });
    db.all('SELECT id, name, email, created_at FROM users WHERE role = "organizer"', (err, organizers) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        res.json(organizers);
    });
});

// Booking API (uses bookings table)
app.post('/api/book', authenticateToken, (req, res) => {
    const userId = req.user && (req.user.userId || req.user.id);
    const { event_id } = req.body;
    if (!event_id) return res.status(400).json({ success: false, message: 'event_id required' });

    db.get('SELECT id, title, price, image_path, date, location, status FROM events WHERE id = ?', [event_id], (err, event) => {
        if (err) return res.status(500).json({ success: false, message: 'Database error' });
        if (!event || event.status !== 'approved') return res.status(404).json({ success: false, message: 'Event not found or not approved.' });

        const ticket_id = `TKT${event.id}${userId}${Date.now().toString().slice(-5)}`;
        db.run('INSERT INTO bookings (user_id, event_id, ticket_id) VALUES (?, ?, ?)', [userId, event.id, ticket_id], function (insertErr) {
            if (insertErr) return res.status(500).json({ success: false, message: 'Failed to save booking.' });
            return res.json({ success: true, message: 'Booking successful', ticket_id, booking_id: this.lastID });
        });
    });
});

// Get bookings for logged-in user
app.get('/api/my-tickets', authenticateToken, (req, res) => {
    const userId = req.user && (req.user.userId || req.user.id);
    db.all(`SELECT b.id as booking_id, b.ticket_id, b.created_at, e.id as event_id, e.title, e.date, e.location, e.price, e.image_path FROM bookings b LEFT JOIN events e ON b.event_id = e.id WHERE b.user_id = ? ORDER BY b.created_at DESC`, [userId], (err, rows) => {
        if (err) return res.status(500).json({ success: false, message: 'Database error' });
        res.json({ success: true, bookings: rows });
    });
});

// Cancel booking (delete)
app.delete('/api/cancel_ticket/:id', authenticateToken, (req, res) => {
    const bookingId = req.params.id;
    const userId = req.user && (req.user.userId || req.user.id);
    db.run('DELETE FROM bookings WHERE id = ? AND user_id = ?', [bookingId, userId], function (err) {
        if (err) return res.status(500).json({ success: false, message: 'Database error.' });
        if (this.changes === 0) return res.status(404).json({ success: false, message: 'Ticket not found or access denied.' });
        res.json({ success: true, message: 'Ticket cancelled successfully.' });
    });
});

// Serve HTML files
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/admin-login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin-login.html')));
app.get('/admin-panel', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin_panel.html')));
app.get('/organizer-login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'organizer-login.html')));
app.get('/dashboard_organizer', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard_organizer.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'public', 'register.html')));
app.get('/my_tickets', (req, res) => res.sendFile(path.join(__dirname, 'public', 'my_tickets.html')));
app.get('/event_detail', (req, res) => res.sendFile(path.join(__dirname, 'public', 'event_detail.html')));

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: 'File too large' });
    res.status(500).json({ message: error.message || 'Server error' });
});

// 404 handlers
app.use('/api/*', (req, res) => res.status(404).json({ message: 'API route not found' }));
app.use((req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// Start server with automatic port retry if in use
const MAX_PORT_RETRIES = 5;
function startServer(port, retriesLeft = MAX_PORT_RETRIES) {
    const numericPort = Number(port) || 3000;
    const server = app.listen(numericPort);

    server.on('listening', () => {
        console.log(`🚀 Server running on http://localhost:${numericPort}`);
    });

    server.on('error', (err) => {
        if (err && err.code === 'EADDRINUSE') {
            if (retriesLeft > 0) {
                console.warn(`Port ${numericPort} in use, trying ${numericPort + 1}... (${retriesLeft} retries left)`);
                // wait briefly then retry on next port
                setTimeout(() => startServer(numericPort + 1, retriesLeft - 1), 300);
            } else {
                console.error(`Port ${numericPort} already in use and no retries left. Exiting.`);
                process.exit(1);
            }
        } else {
            console.error('Server error:', err);
            process.exit(1);
        }
    });
}

startServer(process.env.PORT || PORT);