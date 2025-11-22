require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const multer = require('multer');
const compression = require('compression');
const fs = require('fs');
const nodemailer = require('nodemailer');
const { google } = require('googleapis');
const { send } = require('process');
const { config } = require('dotenv');
const { text } = require('body-parser');

// Initialize Express app
const app = express();

// ======================
// Enhanced Security Middleware
// ======================
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://js.stripe.com"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      fontSrc: ["'self'", "https://js.stripe.com"] 
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Content-Disposition'],
    exposedHeaders: ['Content-Disposition']
}));

app.use(express.json({ limit: '5000kb' }));
// Serve static files 
app.use('/api/avatars', express.static(path.join(__dirname, 'uploads/avatars'), {
    setHeaders: (res) => {
        res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    }
}));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use('/api/projects', express.static(path.join(__dirname, 'uploads/projects'), {
    setHeaders: (res) => {
        res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    }
}));
app.use(compression());

// Enhanced Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again after 15 minutes'
});

// Apply to all API routes
app.use('/api/', apiLimiter);

// email sending configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.ADMIN_1_EMAIL,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
    accessToken: null // Will be set when needed
  }
});

async function getAccessToken() {
  try {
    const oAuth2Client = new google.auth.OAuth2(
      process.env.CLIENT_ID,
      process.env.CLIENT_SECRET,
      process.env.REDIRECT_URI
    );
    oAuth2Client.setCredentials({ refresh_token: process.env.REFRESH_TOKEN });
    const accessToken = await oAuth2Client.getAccessToken();
    return accessToken.token;
  } catch (error) {
    console.error('Error getting access token:', error);
    throw error;
  }
}

async function sendPasswordResetEmail(email, firstName, lastName, newPassword) {
  try {
    // Get new access token for each email (optional - you can cache it)
    const accessToken = await getAccessToken();
    transporter.options.auth.accessToken = accessToken;

    const mailOptions = {
      from: process.env.ADMIN_1_EMAIL,
      to: email,
      subject: 'Password Reset Request',
      html: `
        <p>Hello ${firstName} ${lastName},</p>
        <p>We have received a password reset request for your account.</p>
        <p>Your new login credentials are below:</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Password:</strong> ${newPassword}</p>
        <p>Please login and change your password immediately for security reasons.</p>
        <p>Regards,<br>Support Team</p>
      `
    };

    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw new Error('Failed to send password reset email');
  }
}

// ======================
// Optimized Database Configuration
// ======================
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'client_portal',
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 1000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  namedPlaceholders: true  
});

// Database connection test
const testDatabaseConnection = async () => {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log('Database connection established');
  } catch (err) {
    console.error('Database connection failed:', err);
    process.exit(1);
  }
};

// ======================
// JWT Configuration
// ======================
const JWT_SECRET = process.env.JWT_SECRET || uuidv4();
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

// ======================
// Enhanced Utility Functions
// ======================
const asyncHandler = fn => (req, res, next) => 
  Promise.resolve(fn(req, res, next)).catch(next);

const verifyToken = token => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
};

// Admin check middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      success: false, 
      error: 'Unauthorized' 
    });
  }
  next();
};

// Add this new function here
const ensureUploadsDir = () => {
  const uploadDirs = [
    path.join(__dirname, 'uploads/avatars'),
    path.join(__dirname, 'uploads/projects')
  ];
  
  uploadDirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

// ======================
// Optimized Database Initialization
// ======================
const initializeDatabase = async () => {
  try {
    // Create uploads directory if it doesn't exist
    const uploadDir = path.join(__dirname, 'uploads/avatars');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    await pool.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('user', 'admin') DEFAULT 'user',
      google_id VARCHAR(255) NULL,  
      profile_pic VARCHAR(512) NULL,
      last_login TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_email (email)
    );
  `);

    await pool.execute(`
      CREATE TABLE IF NOT EXISTS projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        status ENUM('Not Started', 'In Progress', 'Review', 'Completed') DEFAULT 'Not Started',
        progress TINYINT DEFAULT 0,
        due_date DATE,
        manager VARCHAR(100),
        file_path VARCHAR(512) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_user_id (user_id)
      );
    `);

    await pool.execute(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        due_date DATE,
        status ENUM('Pending', 'In Progress', 'Completed', 'Overdue') DEFAULT 'Pending',
        priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        INDEX idx_project_id (project_id),
        INDEX idx_due_date (due_date)
      );
    `);

    await pool.execute(`
      CREATE TABLE IF NOT EXISTS messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        sender_id INT NOT NULL,
        subject VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    console.log('Database tables verified/created');
  } catch (err) {
    console.error('Database initialization failed:', err);
    process.exit(1);
  }
};

// ======================
// Optimized File Upload Configuration
// ======================
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, 'uploads/avatars');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const filename = `${req.user.id}-${Date.now()}${ext}`;
      cb(null, filename);
    }
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

//  projectUpload configuration
const projectUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, 'uploads/projects');
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const filename = `${req.params.id}-${Date.now()}${ext}`;
      cb(null, filename);
    }
  }),
  limits: { fileSize: 200 * 1024 * 1024 }, // 200MB limit
  fileFilter: (req, file, cb) => {
    cb(null, true); // Accept all file types
  }
});

// ======================
// Enhanced Authentication Middleware
// ======================
const authenticate = asyncHandler(async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      error: 'Authentication token required' 
    });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ 
      success: false, 
      error: 'Invalid or expired token' 
    });
  }

  try {
    const [users] = await pool.execute(
      'SELECT id, first_name, last_name, email, role, profile_pic FROM users WHERE id = ?',
      [decoded.id]
    );
    
    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    req.user = users[0];
    next();
  } catch (err) {
    next(err);
  }
});

// Serve static files
app.use('/avatars', express.static(path.join(__dirname, 'uploads/avatars')));


app.post('/api/google-login', asyncHandler(async (req, res) => {
  const { email, googleId, name, profilePic } = req.body;

  if (!email) {
    return res.status(400).json({ 
      success: false, 
      error: 'Email is required' 
    });
  }

  try {
    console.log('Attempting Google login for:', email); // Add logging
    
    const [users] = await pool.execute(
      'SELECT id, first_name, last_name, email, role FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      console.log('No user found for email:', email);
      return res.status(403).json({ 
        success: false, 
        error: 'No account found with this email. Please register first.' 
      });
    }

    const user = users[0];
    
    // Update last login and Google ID if not set
    await pool.execute(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP, google_id = IFNULL(google_id, ?) WHERE id = ?',
      [googleId, user.id]
    );

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    console.log('Google login successful for user:', user.id);
    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Google login error:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Google login failed. Please try again.',
      details: err.message // Include error details for debugging
    });
  }
}));

app.post('/api/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ 
      success: false, 
      error: 'Email and password are required' 
    });
  }

  try {
    const [users] = await pool.execute(
      'SELECT id, first_name, last_name, email, password, role FROM users WHERE email = ?',
      [email]
    );
    
    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials' 
      });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials' 
      });
    }

    // Update last login
    await pool.execute(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
      [user.id]
    );

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Login failed. Please try again.',
      details: err.message 
    });
  }
}));

// User Routes
app.get('/api/user', authenticate, asyncHandler(async (req, res) => {
  try {
    // Get the complete user data including dates
    const [users] = await pool.execute(
      'SELECT id, first_name, last_name, email, role, profile_pic, created_at, last_login FROM users WHERE id = ?',
      [req.user.id]
    );
    
    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    const user = users[0];
    
    res.json({
      success: true,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        profilePic: user.profile_pic,
        createdAt: user.created_at,
        lastLogin: user.last_login
      }
    });
  } catch (err) {
    console.error('Error fetching user data:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch user data' 
    });
  }
}));

// profile update route to require password verification
app.post('/api/update-profile', authenticate, asyncHandler(async (req, res) => {
    const { firstName, lastName, email, currentPassword } = req.body;

    if (!firstName || !lastName || !email || !currentPassword) {
        return res.status(400).json({ 
            success: false, 
            error: 'All fields including current password are required' 
        });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ 
            success: false, 
            error: 'Invalid email format' 
        });
    }

    try {
        // First verify the current password
        const [users] = await pool.execute(
            'SELECT password FROM users WHERE id = ?',
            [req.user.id]
        );
        
        if (users.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(currentPassword, user.password);

        if (!isMatch) {
            return res.status(401).json({ 
                success: false, 
                error: 'Current password is incorrect' 
            });
        }

        // Check if email is being changed
        if (email !== req.user.email) {
            const [existing] = await pool.execute(
                'SELECT id FROM users WHERE email = ? AND id != ?',
                [email, req.user.id]
            );

            if (existing.length > 0) {
                return res.status(409).json({ 
                    success: false, 
                    error: 'Email already in use' 
                });
            }
        }

        await pool.execute(
            'UPDATE users SET first_name = ?, last_name = ?, email = ? WHERE id = ?',
            [firstName, lastName, email, req.user.id]
        );

        return res.json({ 
            success: true,
            user: {
                id: req.user.id,
                firstName,
                lastName,
                email,
                role: req.user.role
            }
        });
    } catch (err) {
        console.error('Profile update error:', err);
        return res.status(500).json({ 
            success: false, 
            error: 'Profile update failed' 
        });
    }
}));

// Avatar Upload
app.post('/api/upload-avatar', 
  authenticate,
  upload.single('avatar'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const avatarPath = `/avatars/${req.file.filename}`;
    
    await pool.execute(
      'UPDATE users SET profile_pic = ? WHERE id = ?',
      [avatarPath, req.user.id]
    );

    res.json({ 
      success: true,
      avatarUrl: avatarPath
    });
  })
);

// password change feature from account section in dashboad
app.post('/api/change-password', authenticate, asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword) {
        return res.status(400).json({ 
            success: false, 
            error: 'Current and new password are required' 
        });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({ 
            success: false, 
            error: 'New password must be at least 8 characters' 
        });
    }

    try {
        // Get user's current password hash from database
        const [users] = await pool.execute(
            'SELECT password FROM users WHERE id = ?',
            [req.user.id]
        );
        
        if (users.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        const user = users[0];
        
        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ 
                success: false, 
                error: 'Current password is incorrect' 
            });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 12);

        // Update password in database
        await pool.execute(
            'UPDATE users SET password = ? WHERE id = ?',
            [hashedPassword, req.user.id]
        );

        return res.json({ 
            success: true,
            message: 'Password updated successfully'
        });
    } catch (err) {
        console.error('Password change error:', err);
        return res.status(500).json({ 
            success: false, 
            error: 'Password change failed' 
        });
    }
}));

app.post('/api/verify-password', authenticate, asyncHandler(async (req, res) => {
    const { currentPassword } = req.body;

    if (!currentPassword) {
        return res.status(400).json({ 
            success: false, 
            error: 'Current password is required' 
        });
    }

    try {
        const [users] = await pool.execute(
            'SELECT password FROM users WHERE id = ?',
            [req.user.id]
        );
        
        if (users.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'User not found' 
            });
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(currentPassword, user.password);

        if (!isMatch) {
            return res.status(401).json({ 
                success: false, 
                error: 'Current password is incorrect' 
            });
        }

        return res.json({ 
            success: true,
            message: 'Password verified'
        });
    } catch (err) {
        console.error('Password verification error:', err);
        return res.status(500).json({ 
            success: false, 
            error: 'Password verification failed' 
        });
    }
}));


app.post('/api/forgot-password', asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ 
      success: false, 
      error: 'Email is required' 
    });
  }

  try {
    // Check if user exists
    const [users] = await pool.execute(
      'SELECT id, first_name, last_name FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'The email is not registered. Please check the entered email or contact the admin.' 
      });
    }

    const user = users[0];
    
    // Generate a random password
    const generatePassword = () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
      let password = '';
      
      // Ensure at least one number and one special character
      password += chars[Math.floor(Math.random() * 52)]; // letter
      password += chars[52 + Math.floor(Math.random() * 10)]; // number
      password += chars[62 + Math.floor(Math.random() * 10)]; // special char
      
      // Fill the rest
      for (let i = 0; i < 9; i++) {
        password += chars[Math.floor(Math.random() * chars.length)];
      }
      
      // Shuffle the password
      return password.split('').sort(() => 0.5 - Math.random()).join('');
    };

    const newPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password in database
    await pool.execute(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, user.id]
    );

    // Send email with new password
    await sendPasswordResetEmail(email, user.first_name, user.last_name, newPassword);

    return res.json({ 
      success: true,
      message: 'Password reset email sent successfully'
    });
  } catch (err) {
    console.error('Password reset error:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to process password reset' 
    });
  }
}));

// Payment Methods Route
app.get('/api/payment-methods', authenticate, asyncHandler(async (req, res) => {
  try {
    // In a real implementation, you would fetch available payment methods from a database
    // or payment gateway API. This is just a mock response.
    const paymentMethods = [
      { id: 'gpay', name: 'Google Pay', logo: 'https://example.com/gpay.png' },
      { id: 'phonepe', name: 'PhonePe', logo: 'https://example.com/phonepe.png' },
      { id: 'paytm', name: 'Paytm', logo: 'https://example.com/paytm.png' },
      { id: 'bank_transfer', name: 'Bank Transfer', logo: 'https://example.com/bank.png' }
    ];
    
    res.json({ success: true, paymentMethods });
  } catch (err) {
    console.error('Error fetching payment methods:', err);
    res.status(500).json({ success: false, error: 'Failed to load payment methods' });
  }
}));

// Project Routes
app.get('/api/projects/:id/download', authenticate, asyncHandler(async (req, res) => {
    try {
        const [projects] = await pool.execute(
            'SELECT file_path FROM projects WHERE id = ?',
            [req.params.id]
        );
        
        if (projects.length === 0 || !projects[0].file_path) {
            return res.status(404).json({ success: false, error: 'File not found' });
        }
        
        const filePath = path.join(__dirname, 'uploads/projects', path.basename(projects[0].file_path));
        res.download(filePath, (err) => {
            if (err) {
                console.error('Download error:', err);
                res.status(500).json({ success: false, error: 'File download failed' });
            }
        });
    } catch (err) {
        console.error('Download error:', err);
        res.status(500).json({ success: false, error: 'File download failed' });
    }
}));

// Dashboard Routes
app.get('/api/dashboard', authenticate, asyncHandler(async (req, res) => {
  try {
    const userId = req.user.id;
    
      if (req.user.role === 'admin') {
        return res.redirect('/admin.html');
      }

   const [stats, projects, tasks, messages, activities] = await Promise.all([
      pool.execute(`
        SELECT 
          (SELECT COUNT(*) FROM projects WHERE user_id = ? AND status != "Completed") as activeProjects,
          (SELECT COUNT(*) FROM tasks t 
          JOIN projects p ON t.project_id = p.id 
          WHERE p.user_id = ? AND t.status != "Completed" AND t.due_date <= CURDATE()) as dueTasks,
          (SELECT COUNT(*) FROM messages WHERE user_id = ? AND is_read = FALSE) as unreadMessages
      `, [userId, userId, userId]),
      
      pool.execute(
        'SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC LIMIT 5',
        [userId]
      ),

      pool.execute(`
        SELECT t.*, p.name AS project_name 
        FROM tasks t
        JOIN projects p ON t.project_id = p.id
        WHERE p.user_id = ? AND t.status != "Completed" AND t.due_date <= CURDATE()
        ORDER BY t.due_date ASC LIMIT 5
      `, [userId]),
      
      pool.execute(`
        SELECT * FROM messages 
        WHERE user_id = ? AND is_read = FALSE
        ORDER BY created_at DESC LIMIT 5
      `, [userId]),
      
      pool.execute(`
        (SELECT id, 'message' as type, subject as title, content as message, created_at as time 
        FROM messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 3)
        UNION
        (SELECT id, 'project' as type, name as title, status as message, updated_at as time 
        FROM projects WHERE user_id = ? ORDER BY updated_at DESC LIMIT 3)
        ORDER BY time DESC LIMIT 5
      `, [userId, userId])
    ]);

    const [user] = await pool.execute(
      'SELECT first_name, last_name FROM users WHERE id = ?', 
      [userId]
    );
        // Add debug logging
        console.log('Dashboard stats:', stats[0][0]);
        console.log('Projects:', projects[0]);
        console.log('Activities:', activities[0]);


      res.json({
        success: true,
        data: {
          clientName: `${user[0].first_name} ${user[0].last_name}`,
          stats: {
            activeProjects: stats[0][0].activeProjects,
            dueTasks: stats[0][0].dueTasks,
            unreadMessages: stats[0][0].unreadMessages
          },
          projects: projects[0],
          tasks: tasks[0],
          messages: messages[0], 
          activities: activities[0]
      }
    });
  } catch (err) {
    console.error('Dashboard data error:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to load dashboard data' 
    });
  }
}));

// Admin Routes
app.post('/api/admin/projects', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { userId, name, description, status, progress, dueDate, manager } = req.body;

  try {
    const [result] = await pool.execute(
      'INSERT INTO projects (user_id, name, description, status, progress, due_date, manager) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, name, description, status, progress, dueDate, manager]
    );

    res.json({ 
      success: true,
      projectId: result.insertId
    });
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create project' 
    });
  }
}));

app.post('/api/admin/projects/:id/upload', 
  authenticate, 
  requireAdmin,
  projectUpload.single('projectFile'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    // First get current file to delete it
    const [projects] = await pool.execute(
      'SELECT file_path FROM projects WHERE id = ?',
      [req.params.id]
    );
    
    if (projects.length > 0 && projects[0].file_path) {
      try {
        const oldFilePath = path.join(__dirname, 'uploads/projects', path.basename(projects[0].file_path));
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      } catch (err) {
        console.error('Error deleting old file:', err);
      }
    }

    const filePath = `/api/projects/${req.file.filename}`;
    
    await pool.execute(
      'UPDATE projects SET file_path = ? WHERE id = ?',
      [filePath, req.params.id]
    );

    res.json({ 
      success: true,
      filePath
    });
  })
);

app.delete('/api/admin/projects/:id/file', 
  authenticate, 
  requireAdmin,
  asyncHandler(async (req, res) => {
    // First get current file to delete it
    const [projects] = await pool.execute(
      'SELECT file_path FROM projects WHERE id = ?',
      [req.params.id]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (projects[0].file_path) {
      try {
        const oldFilePath = path.join(__dirname, 'uploads/projects', path.basename(projects[0].file_path));
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      } catch (err) {
        console.error('Error deleting old file:', err);
        return res.status(500).json({ success: false, error: 'Failed to delete file' });
      }
    }

    await pool.execute(
      'UPDATE projects SET file_path = NULL WHERE id = ?',
      [req.params.id]
    );

    res.json({ 
      success: true,
      message: 'File removed successfully'
    });
  })
);

app.post('/api/admin/tasks', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { projectId, title, description, dueDate, status, priority } = req.body;

  try {
    const [result] = await pool.execute(
      'INSERT INTO tasks (project_id, title, description, due_date, status, priority) VALUES (?, ?, ?, ?, ?, ?)',
      [projectId, title, description, dueDate, status, priority]
    );

    res.json({ 
      success: true,
      taskId: result.insertId
    });
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create task' 
    });
  }
}));

app.post('/api/admin/messages', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { userId, subject, content } = req.body;

  try {
    const [result] = await pool.execute(
      'INSERT INTO messages (user_id, sender_id, subject, content) VALUES (?, ?, ?, ?)',
      [userId, req.user.id, subject, content]
    );

    res.json({ 
      success: true,
      messageId: result.insertId
    });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send message' 
    });
  }
}));

app.post('/api/admin/users', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, adminPassword } = req.body;

  // Validate admin password first
  const [admin] = await pool.execute(
    'SELECT password FROM users WHERE id = ?',
    [req.user.id]
  );

  const isMatch = await bcrypt.compare(adminPassword, admin[0].password);
  if (!isMatch) {
    return res.status(401).json({ 
      success: false, 
      error: 'Admin password is incorrect' 
    });
  }

  // Validate user data
  if (!firstName || !lastName || !email || !password) {
    return res.status(400).json({ 
      success: false, 
      error: 'All fields are required' 
    });
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ 
      success: false, 
      error: 'Invalid email format' 
    });
  }

  if (password.length < 8) {
    return res.status(400).json({ 
      success: false, 
      error: 'Password must be at least 8 characters' 
    });
  }

  try {
    // Check if email exists
    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existing.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: 'Email already registered' 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const [result] = await pool.execute(
      'INSERT INTO users (first_name, last_name, email, password) VALUES (?, ?, ?, ?)',
      [firstName, lastName, email, hashedPassword]
    );

    return res.json({
      success: true,
      userId: result.insertId
    });

  } catch (err) {
    console.error('User creation error:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'User creation failed. Please try again.' 
    });
  }
}));

// Account Deletion
app.post('/api/delete-account', authenticate, asyncHandler(async (req, res) => {
  try {
    await pool.execute('DELETE FROM users WHERE id = ?', [req.user.id]);
    
    return res.json({ 
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (err) {
    console.error('Account deletion error:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Account deletion failed' 
    });
  }
}));

// Admin Routes - User Management
app.post('/api/admin/login', asyncHandler(async (req, res) => {
  const { email, password, secretKey } = req.body;

  if (!email || !password || !secretKey) {
    return res.status(400).json({ 
      success: false, 
      error: 'Email, password and secret key are required' 
    });
  }

  if (secretKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(401).json({ 
      success: false, 
      error: 'Invalid secret key' 
    });
  }

  try {
    const [users] = await pool.execute(
      'SELECT id, first_name, last_name, email, password, role FROM users WHERE email = ?',
      [email]
    );
    
    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials' 
      });
    }

    const user = users[0];
    
    // Verify the user is actually an admin
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        error: 'Admin access required' 
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials' 
      });
    }

    // Update last login
    await pool.execute(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
      [user.id]
    );

    // Generate token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ 
      success: false, 
      error: 'Admin login failed. Please try again.' 
    });
  }
}));

// Get all users
app.get('/api/admin/users', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, first_name, last_name, email, role, profile_pic, created_at, last_login FROM users'
    );
    
    res.json({
      success: true,
      users: users.map(user => ({
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        profilePic: user.profile_pic,
        createdAt: user.created_at,
        lastLogin: user.last_login
      }))
    });
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch users' 
    });
  }
}));

// Get user details
app.get('/api/admin/users/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    const [users] = await pool.execute(
      `SELECT id, first_name, last_name, email, role, profile_pic, 
       created_at, last_login FROM users WHERE id = ?`,
      [req.params.id]
    );
    
    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    const user = users[0];
    
    // Get user's projects
    const [projects] = await pool.execute(
      'SELECT * FROM projects WHERE user_id = ?',
      [req.params.id]
    );
    
    // Get user's messages
    const [messages] = await pool.execute(
      'SELECT * FROM messages WHERE user_id = ?',
      [req.params.id]
    );

    res.json({
      success: true,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
        profilePic: user.profile_pic,
        createdAt: user.created_at,
        lastLogin: user.last_login,
        projects,
        messages
      }
    });
  } catch (err) {
    console.error('Error fetching user details:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch user details' 
    });
  }
}));

// Update user role
app.put('/api/admin/users/:id/role', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { role } = req.body;
  
  if (!role || !['user', 'admin'].includes(role)) {
    return res.status(400).json({ 
      success: false, 
      error: 'Invalid role specified' 
    });
  }

  try {
    await pool.execute(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, req.params.id]
    );

    res.json({ 
      success: true,
      message: 'User role updated successfully'
    });
  } catch (err) {
    console.error('Error updating user role:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update user role' 
    });
  }
}));

// Delete user
app.delete('/api/admin/users/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    await pool.execute('DELETE FROM users WHERE id = ?', [req.params.id]);
    
    res.json({ 
      success: true,
      message: 'User deleted successfully'
    });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete user' 
    });
  }
}));

// Admin Routes - Project Management
app.get('/api/admin/projects', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    const [projects] = await pool.execute(
      `SELECT p.*, u.first_name, u.last_name, u.email 
       FROM projects p JOIN users u ON p.user_id = u.id`
    );
    
    res.json({
      success: true,
      projects
    });
  } catch (err) {
    console.error('Error fetching projects:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch projects' 
    });
  }
}));

// Get single project
app.get('/api/admin/projects/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    const [projects] = await pool.execute(
      `SELECT p.*, u.first_name, u.last_name, u.email 
       FROM projects p JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [req.params.id]
    );
    
    if (projects.length === 0) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }
    
    res.json({ success: true, ...projects[0] });
  } catch (err) {
    console.error('Error fetching project:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch project' });
  }
}));

// Update project
app.put('/api/admin/projects/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { name, description, status, progress, dueDate, manager } = req.body;
  
  try {
    await pool.execute(
      `UPDATE projects SET 
        name = ?, 
        description = ?, 
        status = ?, 
        progress = ?, 
        due_date = ?, 
        manager = ?
       WHERE id = ?`,
      [name, description, status, progress, dueDate, manager, req.params.id]
    );
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error updating project:', err);
    res.status(500).json({ success: false, error: 'Failed to update project' });
  }
}));

// Get single task
app.get('/api/admin/tasks/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    const [tasks] = await pool.execute(
      `SELECT t.*, p.name as project_name, u.first_name, u.last_name, u.email 
       FROM tasks t 
       JOIN projects p ON t.project_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE t.id = ?`,
      [req.params.id]
    );
    
    if (tasks.length === 0) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }
    
    res.json({ success: true, ...tasks[0] });
  } catch (err) {
    console.error('Error fetching task:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch task' });
  }
}));

// Update task
app.put('/api/admin/tasks/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  const { title, description, dueDate, status, priority } = req.body;
  
  try {
    await pool.execute(
      `UPDATE tasks SET 
        title = ?, 
        description = ?, 
        due_date = ?, 
        status = ?, 
        priority = ?
       WHERE id = ?`,
      [title, description, dueDate, status, priority, req.params.id]
    );
    
    res.json({ success: true });
  } catch (err) {
    console.error('Error updating task:', err);
    res.status(500).json({ success: false, error: 'Failed to update task' });
  }
}));

// Admin Routes - Task Management
app.get('/api/admin/tasks', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    const [tasks] = await pool.execute(
      `SELECT t.*, p.name as project_name, u.first_name, u.last_name, u.email 
       FROM tasks t 
       JOIN projects p ON t.project_id = p.id
       JOIN users u ON p.user_id = u.id`
    );
    
    res.json({
      success: true,
      tasks
    });
  } catch (err) {
    console.error('Error fetching tasks:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch tasks' 
    });
  }
}));

// Admin Routes - Message Management
app.get('/api/admin/messages', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    const [messages] = await pool.execute(
      `SELECT m.*, 
       u1.first_name as user_first_name, u1.last_name as user_last_name, u1.email as user_email,
       u2.first_name as sender_first_name, u2.last_name as sender_last_name, u2.email as sender_email
       FROM messages m
       JOIN users u1 ON m.user_id = u1.id
       JOIN users u2 ON m.sender_id = u2.id`
    );
    
    res.json({
      success: true,
      messages
    });
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch messages' 
    });
  }
}));

app.get('/api/admin/messages/:id', authenticate, requireAdmin, asyncHandler(async (req, res) => {
  try {
    const [messages] = await pool.execute(
      `SELECT m.*, 
       u1.first_name as user_first_name, u1.last_name as user_last_name, u1.email as user_email,
       u2.email as sender_email
       FROM messages m
       JOIN users u1 ON m.user_id = u1.id
       JOIN users u2 ON m.sender_id = u2.id
       WHERE m.id = ?`,
      [req.params.id]
    );
    
    if (messages.length === 0) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }
    
    res.json({ success: true, message: messages[0] });
  } catch (err) {
    console.error('Error fetching message:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch message' });
  }
}));

// ======================
// Error Handling
// ======================
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ 
      success: false,
      error: err.code === 'LIMIT_FILE_SIZE' 
        ? 'File too large (max 200MB)'
        : 'File upload error'
    });
  }
});
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ 
    success: false, 
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    error: 'Endpoint not found' 
  });
});

// ======================
// Start Server
// ======================
const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  ensureUploadsDir();
  await testDatabaseConnection();
  await initializeDatabase();
  console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});