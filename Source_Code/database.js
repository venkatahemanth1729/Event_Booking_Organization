const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
const fs = require('fs');

const dbPath = path.join(__dirname, 'eventease.db');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads', 'events');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
        initializeDatabase();
    }
});

function initializeDatabase() {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) {
            console.error('Error creating users table:', err);
        } else {
            console.log('Users table ready');
            createDefaultUsers();
        }
    });

    // Events table
    db.run(`CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        location TEXT NOT NULL,
        city TEXT NOT NULL,
        date TEXT NOT NULL,
        time TEXT,
        price DECIMAL(10,2) NOT NULL,
        image_path TEXT,
        status TEXT DEFAULT 'pending',
        added_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (added_by) REFERENCES users (id)
    )`, (err) => {
        if (err) {
            console.error('Error creating events table:', err);
        } else {
            console.log('Events table ready');
            createSampleEvents();
        }
    });

    // Tickets table
    db.run(`CREATE TABLE IF NOT EXISTS tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        event_id INTEGER,
        quantity INTEGER DEFAULT 1,
        total_price DECIMAL(10,2),
        booked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (event_id) REFERENCES events (id)
    )`, (err) => {
        if (err) {
            console.error('Error creating tickets table:', err);
        } else {
            console.log('Tickets table ready');
        }
    });
}

function createDefaultUsers() {
    // Create default admin user
    const adminPassword = bcrypt.hashSync('admin123', 10);
    db.run(`INSERT OR IGNORE INTO users (id, name, email, password, role) 
            VALUES (1, 'Admin User', 'admin@eventease.com', ?, 'admin')`, 
            [adminPassword],
            (err) => {
                if (err) {
                    console.error('Error creating admin user:', err);
                } else {
                    console.log('Admin user created/verified');
                }
            });

    // Create default organizer user
    const organizerPassword = bcrypt.hashSync('organizer123', 10);
    db.run(`INSERT OR IGNORE INTO users (id, name, email, password, role) 
            VALUES (2, 'Event Organizer', 'organizer@eventease.com', ?, 'organizer')`, 
            [organizerPassword],
            (err) => {
                if (err) {
                    console.error('Error creating organizer user:', err);
                } else {
                    console.log('Organizer user created/verified');
                }
            });
}

function createSampleEvents() {
    // Check if events already exist
    db.get("SELECT COUNT(*) as count FROM events", (err, row) => {
        if (err) {
            console.error('Error checking events:', err);
            return;
        }

        if (row.count === 0) {
            const sampleEvents = [
                {
                    title: "Comedy Night Live",
                    description: "An evening of hilarious standup comedy",
                    category: "Standup",
                    location: "City Comedy Club",
                    city: "Hyderabad",
                    date: "2024-12-15",
                    time: "20:00",
                    price: 500,
                    image_path: "images/default-event.jpg",
                    status: "approved",
                    added_by: 1
                },
                {
                    title: "Magic Show Spectacular",
                    description: "Mind-blowing magic and illusions",
                    category: "Magic",
                    location: "Grand Theater",
                    city: "Mumbai",
                    date: "2024-12-20",
                    time: "19:30",
                    price: 800,
                    image_path: "images/default-event.jpg",
                    status: "approved",
                    added_by: 1
                }
            ];

            const stmt = db.prepare(`INSERT INTO events 
                (title, description, category, location, city, date, time, price, image_path, status, added_by) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

            sampleEvents.forEach(event => {
                stmt.run([
                    event.title, event.description, event.category, event.location,
                    event.city, event.date, event.time, event.price, 
                    event.image_path, event.status, event.added_by
                ], (err) => {
                    if (err) {
                        console.error('Error inserting sample event:', err);
                    }
                });
            });

            stmt.finalize();
            console.log("Sample events added to database");
        } else {
            console.log("Events already exist in database");
        }
    });
}

// Handle database errors
db.on('error', (err) => {
    console.error('Database error:', err);
});

process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('Database connection closed.');
        process.exit(0);
    });
});


// Ensure bookings table exists
db.run(`CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    event_id INTEGER,
    ticket_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(event_id) REFERENCES events(id)
)`, (err) => {
    if (err) {
        console.error('Error creating bookings table:', err.message);
    } else {
        console.log('Bookings table ready.');
    }
});

module.exports = db;
