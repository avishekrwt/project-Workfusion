# Workfusion Backend

This is the backend part of the Workfusion project. It is a Node.js and Express server that provides RESTful APIs for the frontend to interact with.

## Table of Contents
- [Overview](#overview)
- [Features](#features)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running the Server](#running-the-server)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
- [Database](#database)
- [Contributing](#contributing)
- [License](#license)

## Overview
The backend of Workfusion is built with Node.js and Express. It handles user authentication, task management, workflow automation, and service integrations. The server communicates with a MongoDB database (or any other database as per configuration) to store and retrieve data.

## Features
- User authentication (signup, login, logout, password reset)
- Task management (create, read, update, delete tasks)
- Workflow automation (create and manage workflows)
- Service integration endpoints
- Admin-specific routes for system management
- File upload handling
- RESTful API design
- Error handling and validation

## Project Structure
```
backend/
└── server/
    ├── node_modules/   # Node.js dependencies
    ├── uploads/        # Directory for uploaded files
    ├── .env            # Environment variables (not committed, example: .env.example)
    ├── package-lock.json
    ├── package.json    # Node.js package configuration
    └── server.js       # Main server file
```

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm (Node Package Manager)
- MongoDB (or your preferred database) installed and running

### Installation
1. Navigate to the backend server directory:
   ```bash
   cd backend/server
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   - Create a `.env` file in the `backend/server` directory based on the example below (or rename `.env.example` if provided).
   - The `.env` file should contain:
     ```
     PORT=3000
     MONGODB_URI=mongodb://localhost:27017/workfusion
     JWT_SECRET=your_jwt_secret_here
     # Add other environment variables as needed
     ```

### Running the Server
To start the server in development mode:
```bash
npm start
```
The server will start on the port specified in the `.env` file (default: 3000).

For development with auto-restart, you can use `nodemon` if installed:
```bash
npx nodemon server.js
```

## Environment Variables
The following environment variables can be set in the `.env` file:
- `PORT`: The port on which the server will run (default: 3000)
- `MONGODB_URI`: The connection string for the MongoDB database
- `JWT_SECRET`: Secret key for signing JSON Web Tokens
- `NODE_ENV`: Environment (development, production, test)

## API Endpoints
The backend provides the following API endpoints (prefix: `/api`):

### Authentication
- `POST /api/register` - Register a new user
- `POST /api/login` - Login a user
- `POST /api/logout` - Logout a user
- `POST /api/forgot-password` - Initiate password reset
- `POST /api/reset-password/:token` - Reset password with token

### Users
- `GET /api/users/profile` - Get current user's profile
- `PUT /api/users/profile` - Update current user's profile

### Tasks
- `GET /api/tasks` - Get all tasks (with optional filtering)
- `POST /api/tasks` - Create a new task
- `GET /api/tasks/:id` - Get a specific task
- `PUT /api/tasks/:id` - Update a specific task
- `DELETE /api/tasks/:id` - Delete a specific task

### Workflows
- `GET /api/workflows` - Get all workflows
- `POST /api/workflows` - Create a new workflow
- `GET /api/workflows/:id` - Get a specific workflow
- `PUT /api/workflows/:id` - Update a specific workflow
- `DELETE /api/workflows/:id` - Delete a specific workflow

### Services
- `GET /api/services` - Get all services
- `POST /api/services` - Create a new service
- `GET /api/services/:id` - Get a specific service
- `PUT /api/services/:id` - Update a specific service
- `DELETE /api/services/:id` - Delete a specific service

### Admin
- `GET /api/admin/stats` - Get system statistics (admin only)
- `GET /api/admin/users` - Get all users (admin only)
- `DELETE /api/admin/users/:id` - Delete a user (admin only)

*Note: Middleware is used to protect routes that require authentication and/or admin privileges.*

## Database
The backend uses MongoDB as the default database. The connection is established via the `MONGODB_URI` environment variable.

If you wish to use a different database, you will need to modify the database connection and model definitions in `server.js`.

## Contributing
Please read the overall project's [Contributing guidelines](../README.md#contributing) for details on how to contribute to the backend.

## License
This project is part of the Workfusion project and is licensed under the MIT License - see the [root LICENSE](../LICENSE) file for details.

---
*Backend developed by Abhishek*