// Admin Dashboard Script - Complete Version
let token;

document.addEventListener('DOMContentLoaded', async function() {
    token = localStorage.getItem('authToken');
    
    if (!token) {
        window.location.href = 'admin_login.html';
        return;
    }

    try {
        // Verify the token and check if user is admin
        const response = await fetch('http://localhost:3001/api/user', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Authentication failed');
        }

        const data = await response.json();
        
        if (data.user.role !== 'admin') {
            throw new Error('Admin access required');
        }

        // Initialize the admin dashboard
        initAdminDashboard();
        
        // Load initial data
        loadUsers();
        loadProjects();
        loadTasks();
        loadMessages();
        
        // Set up form handlers
        setupFormHandlers();
    } catch (error) {
        console.error('Admin access error:', error);
        localStorage.removeItem('authToken');
        window.location.href = 'index.html';
    }
});

const API_BASE_URL = 'http://localhost:3001/api';

// Utility Functions
const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
};

const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Never';
    
    const now = new Date();
    const date = new Date(dateString);
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    
    const intervals = [
        { unit: 'year', seconds: 31536000 },
        { unit: 'month', seconds: 2592000 },
        { unit: 'day', seconds: 86400 },
        { unit: 'hour', seconds: 3600 },
        { unit: 'minute', seconds: 60 }
    ];

    for (const interval of intervals) {
        const count = Math.floor(seconds / interval.seconds);
        if (count >= 1) return `${count} ${interval.unit}${count === 1 ? '' : 's'} ago`;
    }
    
    return 'Recently';
};

const validateEmail = (email) => {
    return /^\S+@\S+\.\S+$/.test(email);
};

const validatePassword = (password) => {
    return password.length >= 8;
};

const getStatusBadge = (status) => {
    const statusMap = {
        'not started': 'bg-secondary',
        'in progress': 'bg-primary',
        'review': 'bg-info',
        'completed': 'bg-success',
        'pending': 'bg-warning',
        'overdue': 'bg-danger',
        'read': 'bg-success',
        'unread': 'bg-warning'
    };
    
    const lowerStatus = status.toLowerCase();
    const badgeClass = statusMap[lowerStatus] || 'bg-secondary';
    
    return `<span class="badge ${badgeClass}">${status}</span>`;
};

// Data Loading Functions
const loadUsers = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/admin/users`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) throw new Error('Failed to load users');
        
        const data = await response.json();
        renderUsersTable(data.users);
    } catch (error) {
        console.error('Error loading users:', error);
        showAlert('danger', 'Failed to load users');
    }
};

const loadProjects = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/admin/projects`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) throw new Error('Failed to load projects');
        
        const data = await response.json();
        renderProjectsTable(data.projects);
    } catch (error) {
        console.error('Error loading projects:', error);
        showAlert('danger', 'Failed to load projects');
    }
};

const loadTasks = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/admin/tasks`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) throw new Error('Failed to load tasks');
        
        const data = await response.json();
        renderTasksTable(data.tasks);
    } catch (error) {
        console.error('Error loading tasks:', error);
        showAlert('danger', 'Failed to load tasks');
    }
};

const loadMessages = async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/admin/messages`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) throw new Error('Failed to load messages');
        
        const data = await response.json();
        renderMessagesTable(data.messages);
    } catch (error) {
        console.error('Error loading messages:', error);
        showAlert('danger', 'Failed to load messages');
    }
};

// Rendering Functions
const renderUsersTable = (users) => {
    const tableBody = document.getElementById('users-table');
    tableBody.innerHTML = users.map(user => `
        <tr>
            <td>${user.id}</td>
            <td>
                ${user.firstName} ${user.lastName}
                ${user.role === 'admin' ? '<span class="badge bg-danger ms-2">Admin</span>' : ''}
            </td>
            <td>${user.email}</td>
            <td>
                ${user.role.charAt(0).toUpperCase() + user.role.slice(1)}
            </td>
            <td>${formatDate(user.createdAt)}</td>
            <td>${formatTimeAgo(user.lastLogin)}</td>
            <td>
                <button class="btn btn-sm btn-info me-1" onclick="viewUserDetails(${user.id})">
                    <i class="bi bi-eye"></i> View
                </button>
                <button class="btn btn-sm btn-danger" onclick="confirmDeleteUser(${user.id})">
                    <i class="bi bi-trash"></i> Delete
                </button>
            </td>
        </tr>
    `).join('');

    // Add event listener for Enter key in search
    document.getElementById('userSearch').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchUsers();
        }
    });
};

const renderProjectsTable = (projects) => {
    const tableBody = document.getElementById('projects-table');
    tableBody.innerHTML = projects.map(project => `
        <tr>
            <td>${project.id}</td>
            <td>${project.name}</td>
            <td>${project.first_name} ${project.last_name} (${project.email})</td>
            <td>${getStatusBadge(project.status)}</td>
            <td>
                <div class="progress" style="height: 6px;">
                    <div class="progress-bar" 
                         role="progressbar" 
                         style="width: ${project.progress || 0}%" 
                         aria-valuenow="${project.progress || 0}" 
                         aria-valuemin="0" 
                         aria-valuemax="100"></div>
                </div>
                <small>${project.progress || 0}%</small>
            </td>
            <td>${formatDate(project.due_date)}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editProject(${project.id})">
                    <i class="bi bi-pencil"></i> Edit
                </button>
            </td>
        </tr>
    `).join('');
};

const renderTasksTable = (tasks) => {
    const tableBody = document.getElementById('tasks-table');
    tableBody.innerHTML = tasks.map(task => `
        <tr>
            <td>${task.id}</td>
            <td>${task.title}</td>
            <td>${task.project_name}</td>
            <td>${task.first_name} ${task.last_name} (${task.email})</td>
            <td>${getStatusBadge(task.status)}</td>
            <td>${formatDate(task.due_date)}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editTask(${task.id})">
                    <i class="bi bi-pencil"></i> Edit
                </button>
            </td>
        </tr>
    `).join('');
};

const renderMessagesTable = (messages) => {
  const tableBody = document.getElementById('messages-table');
  tableBody.innerHTML = messages.map(message => `
    <tr>
      <td>${message.id}</td>
      <td>${message.subject}</td>
      <td>${message.user_first_name} ${message.user_last_name}</td>
      <td>${message.user_email}</td>
      <td>${message.sender_email}</td>
      <td>${formatDate(message.created_at)}</td>
      <td>
        <button class="btn btn-sm btn-info" onclick="viewMessage(${message.id})">
          <i class="bi bi-eye"></i> View
        </button>
      </td>
    </tr>
  `).join('');
};

const viewMessage = async (messageId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/messages/${messageId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) throw new Error('Failed to load message details');
    
    const data = await response.json();
    showMessageDetailsModal(data.message);
  } catch (error) {
    console.error('Error loading message details:', error);
    showAlert('danger', 'Failed to load message details');
  }
};

const showMessageDetailsModal = (message) => {
  const modalContent = document.getElementById('messageDetailsContent');
  
  // Check if sender name exists, otherwise use "Admin" as fallback
  const senderName = message.sender_first_name && message.sender_last_name 
    ? `${message.sender_first_name} ${message.sender_last_name}`
    : 'Admin';
  
  const html = `
    <div class="message-details">
      <div class="row mb-3">
        <div class="col-md-6">
          <p><strong>Subject:</strong> ${message.subject}</p>
        </div>
        <div class="col-md-6">
          <p><strong>Date:</strong> ${formatDate(message.created_at)}</p>
        </div>
      </div>
      <div class="row mb-3">
        <div class="col-md-6">
          <p><strong>Recipient:</strong> ${message.user_first_name} ${message.user_last_name}</p>
          <p><strong>Recipient Email:</strong> ${message.user_email}</p>
        </div>
        <div class="col-md-6">
          <p><strong>Sender:</strong> ${senderName}</p>
          <p><strong>Sender Email:</strong> ${message.sender_email}</p>
        </div>
      </div>
      <div class="mb-3">
        <h5>Message Content</h5>
        <div class="card bg-dark border-secondary p-3">
          ${message.content}
        </div>
      </div>
    </div>
  `;
  
  modalContent.innerHTML = html;
  
  // Show the modal
  const modal = new bootstrap.Modal(document.getElementById('messageDetailsModal'));
  modal.show();
};

// User Management Functions
const viewUserDetails = async (userId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/admin/users/${userId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) throw new Error('Failed to load user details');
        
        const data = await response.json();
        showUserDetailsModal(data.user);
    } catch (error) {
        console.error('Error loading user details:', error);
        showAlert('danger', 'Failed to load user details');
    }
};

const showUserDetailsModal = (user) => {
    const modalContent = document.getElementById('userDetailsContent');
    
    // Construct proper avatar URL
    let avatarUrl;
    if (user.profilePic) {
        if (user.profilePic.startsWith('http')) {
            // Full URL (for social logins)
            avatarUrl = user.profilePic;
        } else {
            // Local uploaded avatar - prepend API base URL
            avatarUrl = user.profilePic.startsWith('/') 
                ? `${API_BASE_URL}${user.profilePic}`
                : `${API_BASE_URL}/${user.profilePic}`;
        }
    } else {
        // Fallback to initials avatar
        avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.firstName + ' ' + user.lastName)}&background=random`;
    }

    // Basic info
    let html = `
        <div class="row mb-4">
            <div class="col-md-3 text-center">
                <img src="${avatarUrl}" 
                     class="rounded-circle mb-2" width="120" height="120"
                     onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(user.firstName.charAt(0) + user.lastName.charAt(0))}&background=random'">
                <h5>${user.firstName} ${user.lastName}</h5>
                <p class="text-muted">${user.email}</p>
                <span class="badge ${user.role === 'admin' ? 'bg-danger' : 'bg-primary'}">
                    ${user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                </span>
            </div>
            <div class="col-md-9">
                <div class="row">
                    <div class="col-md-6">
                        <p><strong>Joined:</strong> ${formatDate(user.createdAt)}</p>
                        <p><strong>Last Login:</strong> ${formatTimeAgo(user.lastLogin)}</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Projects section
    if (user.projects && user.projects.length > 0) {
        html += `
            <div class="mb-4">
                <h5>Projects (${user.projects.length})</h5>
                <div class="table-responsive">
                    <table class="table table-dark table-sm">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Status</th>
                                <th>Progress</th>
                                <th>Due Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${user.projects.map(project => `
                                <tr>
                                    <td>${project.id}</td>
                                    <td>${project.name}</td>
                                    <td>${getStatusBadge(project.status)}</td>
                                    <td>
                                        <div class="progress" style="height: 6px;">
                                            <div class="progress-bar" 
                                                 role="progressbar" 
                                                 style="width: ${project.progress || 0}%" 
                                                 aria-valuenow="${project.progress || 0}" 
                                                 aria-valuemin="0" 
                                                 aria-valuemax="100"></div>
                                        </div>
                                        <small>${project.progress || 0}%</small>
                                    </td>
                                    <td>${formatDate(project.due_date)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    } else {
        html += `<p class="text-muted">No projects found for this user.</p>`;
    }
    
    // Messages section
    if (user.messages && user.messages.length > 0) {
        html += `
            <div>
                <h5>Messages (${user.messages.length})</h5>
                <div class="table-responsive">
                    <table class="table table-dark table-sm">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Subject</th>
                                <th>Date</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${user.messages.map(message => `
                                <tr>
                                    <td>${message.id}</td>
                                    <td>${message.subject}</td>
                                    <td>${formatDate(message.created_at)}</td>
                                    <td>${getStatusBadge(message.is_read ? 'Read' : 'Unread')}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    } else {
        html += `<p class="text-muted">No messages found for this user.</p>`;
    }
    
    modalContent.innerHTML = html;
    
    // Show the modal
    const modal = new bootstrap.Modal(document.getElementById('userDetailsModal'));
    modal.show();
};

const uploadProjectFile = async (projectId, file) => {
  try {
    const formData = new FormData();
    formData.append('projectFile', file);
    
    const response = await fetch(`${API_BASE_URL}/admin/projects/${projectId}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to upload file');
    }
    
    return await response.json();
  } catch (error) {
    console.error('File upload error:', error);
    showAlert('danger', error.message);
    throw error;
  }
};

const removeProjectFile = async () => {
  const projectId = document.getElementById('edit-project-id').value;
  
  try {
    // First get current file to delete it
    const response = await fetch(`${API_BASE_URL}/admin/projects/${projectId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) throw new Error('Failed to load project');
    
    const project = await response.json();
    
    if (project.file_path) {
      // Delete from server
      const deleteResponse = await fetch(`${API_BASE_URL}/admin/projects/${projectId}/file`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!deleteResponse.ok) throw new Error('Failed to remove file');
      
      // Update UI
      document.getElementById('current-file-container').style.display = 'none';
      document.getElementById('edit-project-file').value = '';
      
      showAlert('success', 'File removed successfully');
    }
  } catch (error) {
    console.error('Error removing file:', error);
    showAlert('danger', error.message);
  }
};

const confirmDeleteUser = (userId) => {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        deleteUser(userId);
    }
};

const deleteUser = async (userId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/admin/users/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) throw new Error('Failed to delete user');
        
        const data = await response.json();
        if (data.success) {
            showAlert('success', 'User deleted successfully');
            loadUsers();
        } else {
            throw new Error(data.error || 'Failed to delete user');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showAlert('danger', error.message);
    }
};

// Search Functions
const searchUsers = () => {
    const searchTerm = document.getElementById('userSearch').value.toLowerCase();
    const rows = document.querySelectorAll('#users-table tr');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
};


// Form Handlers
const setupFormHandlers = () => {
    // Add project form - Enhanced with better validation and feedback
    document.getElementById('add-project-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const formData = new FormData(this);
        const submitBtn = this.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        try {
            // Show loading state
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Creating...';
            submitBtn.disabled = true;

            // Validate required fields
            if (!formData.get('userId') || !formData.get('name')) {
                throw new Error('User ID and Project Name are required');
            }

            const response = await fetch(`${API_BASE_URL}/admin/projects`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: formData.get('userId'),
                    name: formData.get('name'),
                    description: formData.get('description'),
                    status: formData.get('status'),
                    progress: formData.get('progress') || 0,
                    dueDate: formData.get('dueDate'),
                    manager: formData.get('manager')
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to add project');
            }
            
            const data = await response.json();
            if (data.success) {
                showAlert('success', `Project "${formData.get('name')}" created successfully!`);
                this.reset();
                loadProjects(); // Refresh projects list
                
                // Switch to projects tab to show the new project
                const projectsTab = new bootstrap.Tab(document.getElementById('projects-tab'));
                projectsTab.show();
            } else {
                throw new Error(data.error || 'Failed to add project');
            }
        } catch (error) {
            console.error('Add project error:', error);
            showAlert('danger', error.message);
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
    
    // Add task form - Enhanced with better validation and feedback
     document.getElementById('add-task-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const formData = new FormData(this);
        const submitBtn = this.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        try {
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Creating...';
            submitBtn.disabled = true;

            // Validate required fields
            if (!formData.get('projectId') || !formData.get('title')) {
                throw new Error('Project ID and Title are required');
            }

            const response = await fetch(`${API_BASE_URL}/admin/tasks`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    projectId: formData.get('projectId'),
                    title: formData.get('title'),
                    description: formData.get('description'),
                    dueDate: formData.get('dueDate'),
                    status: formData.get('status'),
                    priority: formData.get('priority')
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to add task');
            }
            
            const data = await response.json();
            if (data.success) {
                showAlert('success', `Task "${formData.get('title')}" created successfully!`);
                this.reset();
                loadTasks(); // Refresh tasks list
                
                // Switch to tasks tab to show the new task
                const tasksTab = new bootstrap.Tab(document.getElementById('tasks-tab'));
                tasksTab.show();
            } else {
                throw new Error(data.error || 'Failed to add task');
            }
        } catch (error) {
            console.error('Add task error:', error);
            showAlert('danger', error.message);
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
    
    // Send message form - Enhanced with better validation and feedback
    document.getElementById('send-message-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const formData = new FormData(this);
        const submitBtn = this.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        try {
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Sending...';
            submitBtn.disabled = true;

            // Validate required fields
            if (!formData.get('userId') || !formData.get('subject') || !formData.get('content')) {
                throw new Error('All fields are required');
            }

            const response = await fetch(`${API_BASE_URL}/admin/messages`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: formData.get('userId'),
                    subject: formData.get('subject'),
                    content: formData.get('content')
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to send message');
            }
            
            const data = await response.json();
            if (data.success) {
                showAlert('success', `Message "${formData.get('subject')}" sent successfully!`);
                this.reset();
                loadMessages(); // Refresh messages list
                
                // Switch to messages tab to show the new message
                const messagesTab = new bootstrap.Tab(document.getElementById('messages-tab'));
                messagesTab.show();
            } else {
                throw new Error(data.error || 'Failed to send message');
            }
        } catch (error) {
            console.error('Send message error:', error);
            showAlert('danger', error.message);
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });

    // Create User Form - Enhanced with better validation and feedback
    document.getElementById('create-user-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const formData = new FormData(this);
        const submitBtn = this.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        try {
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Creating...';
            submitBtn.disabled = true;

            // Validate required fields
            if (!formData.get('firstName') || !formData.get('lastName') || 
                !formData.get('email') || !formData.get('password') || 
                !formData.get('adminPassword')) {
                throw new Error('All fields are required');
            }

            // Simple email validation
            if (!/^\S+@\S+\.\S+$/.test(formData.get('email'))) {
                throw new Error('Please enter a valid email address');
            }

            // Password length check
            if (formData.get('password').length < 8) {
                throw new Error('Password must be at least 8 characters');
            }

            const response = await fetch(`${API_BASE_URL}/admin/users`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    firstName: formData.get('firstName'),
                    lastName: formData.get('lastName'),
                    email: formData.get('email'),
                    password: formData.get('password'),
                    adminPassword: formData.get('adminPassword')
                })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to create user');
            }
            
            const data = await response.json();
            if (data.success) {
                showAlert('success', `User "${formData.get('firstName')} ${formData.get('lastName')}" created successfully!`);
                this.reset();
                loadUsers(); // Refresh users list
                
                // Switch to users tab to show the new user
                const usersTab = new bootstrap.Tab(document.getElementById('users-tab'));
                usersTab.show();
            } else {
                throw new Error(data.error || 'Failed to create user');
            }
        } catch (error) {
            console.error('Create user error:', error);
            showAlert('danger', error.message);
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
        

    // Edit Project Form
        document.getElementById('edit-project-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = this.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        try {
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';
            submitBtn.disabled = true;

            const projectId = document.getElementById('edit-project-id').value;
            const fileInput = document.getElementById('edit-project-file');
            
            // First upload file if selected
            if (fileInput.files.length > 0) {
            await uploadProjectFile(projectId, fileInput.files[0]);
            }
            
            // Then update project details
            const response = await fetch(`${API_BASE_URL}/admin/projects/${projectId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: document.getElementById('edit-project-name').value,
                description: document.getElementById('edit-project-description').value,
                status: document.getElementById('edit-project-status').value,
                progress: document.getElementById('edit-project-progress').value,
                dueDate: document.getElementById('edit-project-due-date').value,
                manager: document.getElementById('edit-project-manager').value
            })
            });
            
            if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update project');
            }
            
            const data = await response.json();
            if (data.success) {
            showAlert('success', 'Project updated successfully');
            loadProjects();
            bootstrap.Modal.getInstance(document.getElementById('editProjectModal')).hide();
            } else {
            throw new Error(data.error || 'Failed to update project');
            }
        } catch (error) {
            console.error('Update project error:', error);
            showAlert('danger', error.message);
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
        });
  
    // Edit Task Form
    document.getElementById('edit-task-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const submitBtn = this.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';
        submitBtn.disabled = true;

        const response = await fetch(`${API_BASE_URL}/admin/tasks/${document.getElementById('edit-task-id').value}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title: document.getElementById('edit-task-title').value,
                description: document.getElementById('edit-task-description').value,
                dueDate: document.getElementById('edit-task-due-date').value,
                status: document.getElementById('edit-task-status').value,
                priority: document.getElementById('edit-task-priority').value
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update task');
        }
        
        const data = await response.json();
        if (data.success) {
            showAlert('success', 'Task updated successfully');
            loadTasks();
            bootstrap.Modal.getInstance(document.getElementById('editTaskModal')).hide();
        } else {
            throw new Error(data.error || 'Failed to update task');
        }
    } catch (error) {
        console.error('Update task error:', error);
        showAlert('danger', error.message);
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
});

// Make edit functions available globally
   window.editProject = async (projectId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/projects/${projectId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!response.ok) throw new Error('Failed to load project');
    
    const project = await response.json();
    
    // Populate modal fields
    document.getElementById('edit-project-id').value = project.id;
    document.getElementById('edit-project-name').value = project.name;
    document.getElementById('edit-project-description').value = project.description || '';
    document.getElementById('edit-project-status').value = project.status;
    document.getElementById('edit-project-progress').value = project.progress || 0;
    document.getElementById('edit-project-due-date').value = project.due_date ? project.due_date.split('T')[0] : '';
    document.getElementById('edit-project-manager').value = project.manager || '';
    
    // Handle file display
    const fileContainer = document.getElementById('current-file-container');
    const fileLink = document.getElementById('current-file-link');
    
    if (project.file_path) {
      fileContainer.style.display = 'block';
      const fullUrl = `${API_BASE_URL}${project.file_path}`;
      fileLink.href = fullUrl;
      fileLink.textContent = project.file_path.split('/').pop();
      fileLink.setAttribute('target', '_blank');
      fileLink.setAttribute('download', '');
    } else {
      fileContainer.style.display = 'none';
    }
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('editProjectModal'));
    modal.show();
  } catch (error) {
    console.error('Error loading project:', error);
    showAlert('danger', 'Failed to load project');
  }
};

    window.editTask = async (taskId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/admin/tasks/${taskId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) throw new Error('Failed to load task');
            
            const task = await response.json();
            
            // Populate modal fields
            document.getElementById('edit-task-id').value = task.id;
            document.getElementById('edit-task-title').value = task.title;
            document.getElementById('edit-task-description').value = task.description || '';
            document.getElementById('edit-task-due-date').value = task.due_date ? task.due_date.split('T')[0] : '';
            document.getElementById('edit-task-status').value = task.status;
            document.getElementById('edit-task-priority').value = task.priority;
            
            // Show modal
            const modal = new bootstrap.Modal(document.getElementById('editTaskModal'));
            modal.show();
        } catch (error) {
            console.error('Error loading task:', error);
            showAlert('danger', 'Failed to load task');
        }
    };
};

// UI Functions
    const showAlert = (type, message, duration = 5000) => {
    // Remove any existing alerts first
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show mb-3 position-fixed top-0 start-50 translate-middle-x`;
    alertDiv.style.zIndex = '9999';
    alertDiv.style.width = '80%';
    alertDiv.style.maxWidth = '800px';
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;

    document.body.appendChild(alertDiv);
    
    // Auto-dismiss after duration
    setTimeout(() => {
        const bsAlert = bootstrap.Alert.getOrCreateInstance(alertDiv);
        bsAlert.close();
    }, duration);
    
    // Scroll to top if the alert is at the bottom of the viewport
    const alertRect = alertDiv.getBoundingClientRect();
    if (alertRect.bottom > window.innerHeight) {
        window.scrollTo(0, 0);
    }
};


const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('themePreference');
    window.location.href = 'login.html'; 
};

// Initialize admin dashboard
const initAdminDashboard = () => {
    // Load saved theme preference
    const savedTheme = localStorage.getItem('themePreference') || 'dark';
    document.body.setAttribute("data-bs-theme", savedTheme);
};

// Make functions available globally
window.editProject = editProject;
window.editTask = editTask;
window.updateUserRole = updateUserRole;
window.viewMessage = viewMessage;
window.confirmDeleteUser = confirmDeleteUser;
window.viewUserDetails = viewUserDetails;
window.searchUsers = searchUsers;
window.toggleTheme = toggleTheme;
window.logout = logout;