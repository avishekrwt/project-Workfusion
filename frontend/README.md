# Workfusion Frontend

This is the frontend part of the Workfusion project. It consists of static HTML, CSS, and JavaScript files that provide the user interface for the application.

## Table of Contents
- [Overview](#overview)
- [Features](#features)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running the Frontend](#running-the-frontend)
- [Components](#components)
- [Styling](#styling)
- [Contributing](#contributing)
- [License](#license)

## Overview
The frontend of Workfusion is built using vanilla HTML, CSS, and JavaScript. It provides a responsive and interactive user interface for managing workflows, tasks, and services.

## Features
- Responsive design for desktop and mobile devices
- Interactive dashboard with real-time updates
- User authentication and profile management
- Task creation, assignment, and tracking
- Service integration interfaces
- Admin panel for configuration

## Project Structure
```
frontend/
├── image/              # Image assets
├── about.css           # Styles for about page
├── about.html          # About page
├── admin.html          # Admin dashboard
├── admin.js            # Admin dashboard logic
├── admin_login.html    # Admin login page
├── auth.css            # Authentication styles
├── auth.js             # Authentication logic
├── chatbot-widget.html # Chatbot widget
├── chatbot.js          # Chatbot functionality
├── components.js       # Reusable components
├── contact.css         # Contact page styles
├── contact.html        # Contact page
├── dashboard.css       # Dashboard styles
├── dashboard.html      # Main dashboard
├── dashboard.js        # Dashboard logic
├── footer.html         # Footer component
├── forgot-password.html# Forgot password page
├── index.html          # Home page
├── login.html          # User login page
├── main.css            # Main stylesheet
├── navbar.html         # Navigation bar
├── portfolio.css       # Portfolio page styles
├── portfolio.html      # Portfolio page
├── script.js           # Global scripts
├── services.css        # Services page styles
├── services.html       # Services page
└── style.css           # Additional styles
```

## Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Safari, Edge)
- No build tools or dependencies required for basic viewing

### Installation
Since the frontend consists of static files, no installation is required. Simply clone the repository and open the HTML files in your browser.

### Running the Frontend
To view the frontend locally, you can:
1. Open any HTML file directly in your browser (e.g., `index.html`)
2. Or use a static server for better experience (to avoid CORS issues with API calls):
   ```bash
   # Using npx serve (if you have npm installed)
   npx serve -l 8080
   ```
   Then navigate to `http://localhost:8080` in your browser.

Note: For the full functionality, the frontend needs to communicate with the backend server. Make sure the backend is running and configured correctly.

## Components
The frontend includes several reusable components:
- `navbar.html`: Navigation bar included in multiple pages
- `footer.html`: Footer included in multiple pages
- `components.js`: JavaScript functions for common UI operations

## Styling
- CSS files are organized by page/functionality (e.g., `dashboard.css`, `auth.css`)
- `main.css` contains global styles
- `style.css` contains additional custom styles

## Contributing
Please read the overall project's [Contributing guidelines](../README.md#contributing) for details on how to contribute to the frontend.

## License
This project is part of the Workfusion project and is licensed under the MIT License - see the [root LICENSE](../LICENSE) file for details.

---
*Frontend developed by Abhishek*