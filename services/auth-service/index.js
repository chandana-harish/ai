const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-ai-devops-platform';

app.use(cors());
app.use(express.json());

// In-Memory Database for Users (Initialized with default system roles)
const users = [
  {
    id: 'u1',
    name: 'Harish Chandana',
    email: 'admin@devops.ai',
    password: bcrypt.hashSync('AdminPassword123!', 10),
    role: 'Admin'
  },
  {
    id: 'u2',
    name: 'DevOps Engineer',
    email: 'devops@devops.ai',
    password: bcrypt.hashSync('DevopsPassword123!', 10),
    role: 'DevOps'
  },
  {
    id: 'u3',
    name: 'Dev Developer',
    email: 'dev@devops.ai',
    password: bcrypt.hashSync('DeveloperPassword123!', 10),
    role: 'Developer'
  }
];

// Helper to generate token
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Route: Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'auth-service', timestamp: new Date() });
});

// Route: User Registration
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }

  const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: 'User with this email already exists' });
  }

  const assignedRole = ['Admin', 'DevOps', 'Developer', 'Viewer'].includes(role) ? role : 'Developer';

  const newUser = {
    id: 'u_' + Math.random().toString(36).substr(2, 9),
    name,
    email: email.toLowerCase(),
    password: bcrypt.hashSync(password, 10),
    role: assignedRole
  };

  users.push(newUser);
  const token = generateToken(newUser);

  res.status(201).json({
    message: 'User registered successfully',
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role
    }
  });
});

// Route: User Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = generateToken(user);
  res.json({
    message: 'Login successful',
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
});

// Route: Verify Token
app.get('/api/auth/verify', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ valid: true, user: decoded });
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

// Middleware for RBAC
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      if (!roles.includes(decoded.role)) {
        return res.status(403).json({ error: `Forbidden: requires one of the roles: ${roles.join(', ')}` });
      }
      req.user = decoded;
      next();
    } catch (error) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
};

// Route: Get Users (RBAC: Admin or DevOps only)
app.get('/api/auth/users', authorizeRoles('Admin', 'DevOps'), (req, res) => {
  const secureUsers = users.map(({ password, ...user }) => user);
  res.json(secureUsers);
});

app.listen(PORT, () => {
  console.log(`[Authentication Service] running on port ${PORT}`);
});
