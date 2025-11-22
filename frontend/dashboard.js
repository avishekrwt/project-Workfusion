// Dashboard Main Script - Optimized Version

// DOM Elements
const sidebar = document.getElementById('sidebar');
const mainContent = document.getElementById('main-content');
const themeIcon = document.querySelector('.btn-outline-light i');
const clientNameEl = document.getElementById('client-name');
const activeProjectsEl = document.getElementById('active-projects');
const dueTasksEl = document.getElementById('due-tasks');
const activeProjectsCard = document.getElementById('active-projects-card');
const tasksDueCard = document.getElementById('tasks-due-card');
const unreadMessagesEl = document.getElementById('unread-messages');
const unreadMessagesCard = document.getElementById('unread-messages-card');
const projectsTable = document.getElementById('projects-table');
const activityFeed = document.getElementById('activity-feed');

let currentView = 'projects';
let dashboardData = null;

// Configuration
const API_BASE_URL = 'http://localhost:3001/api'; // Adjust based on your API endpoint

// Utility Functions
const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return dateString ? new Date(dateString).toLocaleDateString(undefined, options) : 'No due date';
};

//  formatTimeAgo function
const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Just now';
    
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

const getStatusClass = (status) => {
    const statusMap = {
        'in progress': 'bg-primary',
        'review': 'bg-info',
        'completed': 'bg-success',
        'not started': 'bg-secondary',
        'default': 'bg-warning'
    };
    return statusMap[status.toLowerCase()] || statusMap.default;
};

const getProgressBarClass = (progress) => {
    if (progress < 30) return 'bg-danger';
    if (progress < 70) return 'bg-warning';
    return 'bg-success';
};

// Sidebar Functions
const toggleCollapse = () => {
    const isDesktop = window.innerWidth > 992;
    const chevron = document.querySelector('.collapse-toggle i');
    
    if (isDesktop) {
        sidebar.classList.toggle('collapsed');
        const isCollapsed = sidebar.classList.contains('collapsed');
        chevron.className = isCollapsed ? 'bi-chevron-right' : 'bi-chevron-left';
        localStorage.setItem('sidebarCollapsed', isCollapsed);
    } else {
        sidebar.classList.toggle('expanded');
        const isExpanded = sidebar.classList.contains('expanded');
        chevron.className = isExpanded ? 'bi-chevron-left' : 'bi-chevron-right';
    }
};

const handleSidebarClickOutside = (event) => {
    const collapseToggle = document.querySelector('.collapse-toggle');
    if (window.innerWidth <= 992 && 
        sidebar.classList.contains('expanded') &&
        !sidebar.contains(event.target) && 
        event.target !== collapseToggle && 
        !collapseToggle.contains(event.target)) {
        sidebar.classList.remove('expanded');
        document.querySelector('.collapse-toggle i').className = 'bi-chevron-right';
    }
};

// UI Functions
const toggleTheme = () => {
    const newTheme = document.body.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
    document.body.setAttribute("data-bs-theme", newTheme);
    themeIcon.className = newTheme === "dark" ? "bi bi-moon-stars" : "bi bi-sun";
    localStorage.setItem('themePreference', newTheme); // Save theme preference
};

const logout = () => {
    localStorage.removeItem('authToken');
    window.location.href = 'index.html';
};

// Dashboard Data Functions
const loadProjectsTable = (projects) => {
    if (!projects || projects.length === 0) {
        projectsTable.innerHTML = '<tr><td colspan="5" class="text-center py-4">No projects found</td></tr>';
        return;
    }

    projectsTable.innerHTML = projects.map(project => `
        <tr class="project-row" data-project-id="${project.id}">
            <td>
                <strong>${project.name}</strong>
                <div class="text-muted small">Managed by ${project.manager || 'Not assigned'}</div>
            </td>
            <td><span class="badge project-status-badge ${getStatusClass(project.status)}">${project.status}</span></td>
            <td>
                <div class="d-flex align-items-center">
                    <div class="progress flex-grow-1" style="height: 6px;">
                        <div class="progress-bar ${getProgressBarClass(project.progress)}" 
                             role="progressbar" 
                             style="width: ${project.progress}%" 
                             aria-valuenow="${project.progress}" 
                             aria-valuemin="0" 
                             aria-valuemax="100"></div>
                    </div>
                    <small class="ms-2">${project.progress}%</small>
                </div>
            </td>
            <td>${formatDate(project.due_date)}</td>
            <td>
                ${project.file_path ? `
                <button class="btn btn-sm btn-success" 
                        onclick="downloadProjectFile(${project.id}, '${project.name.replace(/'/g, "\\'")}')">
                    <i class="bi bi-download"></i> Download
                </button>
                ` : `
                <span class="text-muted">No File</span>
                `}
            </td>
        </tr>
    `).join('');
};

const loadTasksTable = (tasks) => {
  if (!tasks || tasks.length === 0) {
    projectsTable.innerHTML = '<tr><td colspan="4" class="text-center py-4">No due tasks found</td></tr>';
    return;
  }

  projectsTable.innerHTML = tasks.map(task => `
    <tr>
      <td>
        <strong>${task.project_name}</strong>
      </td>
      <td>
        <strong>${task.title}</strong>
        <div class="text-muted small">${task.description || 'No description'}</div>
      </td>
      <td><span class="badge project-status-badge ${getStatusClass(task.status)}">${task.status}</span></td>
      <td>${formatDate(task.due_date)}</td>
    </tr>
  `).join('');
};

// Load messages table
const loadMessagesTable = (messages) => {
  if (!messages || messages.length === 0) {
    projectsTable.innerHTML = '<tr><td colspan="3" class="text-center py-4">No unread messages found</td></tr>';
    return;
  }

  projectsTable.innerHTML = messages.map(message => `
    <tr>
      <td>${message.subject}</td>
      <td>${formatDate(message.created_at)}</td>
      <td>
        <div class="text-truncate" style="max-width: 300px;">${message.content}</div>
      </td>
    </tr>
  `).join('');
};

const loadActivityFeed = (activities) => {
  if (!activities || activities.length === 0) {
    activityFeed.innerHTML = `
        <div class="text-center py-4">
            <i class="bi bi-inbox fs-1 text-muted"></i>
            <p class="mt-2">No recent activity</p>
            <small>Your recent actions will appear here</small>
        </div>
        `;
        return;
    }
  
  
  activityFeed.innerHTML = activities.map(activity => {
        // Add fallbacks for missing properties
        const type = activity.type || 'unknown';
        const title = activity.title || 'Untitled';
        const message = activity.message || 'No details';
        const time = activity.time || new Date().toISOString();

        const isMessage = type === 'message';
        const iconClass = isMessage ? 'bi-chat-left-text text-info' : 'bi-arrow-up-circle text-primary';
        const content = isMessage 
        ? `<strong>${title}</strong>: ${message}`
        : `<strong>${title}</strong>: Status changed to ${message}`;

        return `
        <div class="activity-item" data-activity-id="${activity.id}">
            <div class="d-flex">
            <div class="flex-shrink-0">
                <i class="bi ${iconClass} fs-5"></i>
            </div>
            <div class="flex-grow-1 ms-3">
                <p class="mb-1">${content}</p>
                <small class="activity-time">${formatTimeAgo(time)}</small>
            </div>
            </div>
        </div>
    `; 
  }).join('');
};

const downloadProjectFile = async (projectId, projectName) => {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            alert('Please log in to download files');
            return;
        }

        // Show loading state
        const downloadBtn = document.querySelector(`button[onclick="downloadProjectFile(${projectId}, '${projectName.replace(/'/g, "\\'")}')"]`);
        if (downloadBtn) {
            const originalHtml = downloadBtn.innerHTML;
            downloadBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Downloading...';
            downloadBtn.disabled = true;
        }

        const response = await fetch(`${API_BASE_URL}/projects/${projectId}/download`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to download file');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        
        // Create a clean filename
        const cleanName = projectName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        let extension = 'zip';
        
        // Try to get extension from content type
        const contentType = response.headers.get('content-type');
        if (contentType) {
            const extMap = {
                'application/pdf': 'pdf',
                'application/msword': 'doc',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
                'application/vnd.ms-excel': 'xls',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
                'application/zip': 'zip',
                'image/jpeg': 'jpg',
                'image/png': 'png'
            };
            extension = extMap[contentType] || extension;
        }

        const a = document.createElement('a');
        a.href = url;
        a.download = `${cleanName}_${new Date().toISOString().slice(0,10)}.${extension}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        // Reset button state
        if (downloadBtn) {
            downloadBtn.innerHTML = '<i class="bi bi-download"></i> Download';
            downloadBtn.disabled = false;
        }

    } catch (error) {
        console.error('Download error:', error);
        alert(`Download failed: ${error.message}`);
        
        // Reset button state on error
        const downloadBtn = document.querySelector(`button[onclick="downloadProjectFile(${projectId}, '${projectName.replace(/'/g, "\\'")}')"]`);
        if (downloadBtn) {
            downloadBtn.innerHTML = '<i class="bi bi-download"></i> Download';
            downloadBtn.disabled = false;
        }
    }
};

// Adds click event listeners to stats cards for toggling views
const addStatsCardInteractivity = () => {
 const handleActiveProjectsClick = () => {
    if (!window.dashboardData) {
        console.warn('Dashboard data is not loaded yet');
        return;
    }
    currentView = 'projects';
    document.querySelectorAll('.stats-card').forEach(card => card.classList.remove('active'));
    activeProjectsCard.classList.add('active');
    updateContentView();
  };

  const handleTasksDueClick = () => {
    currentView = 'tasks';
    document.querySelectorAll('.stats-card').forEach(card => card.classList.remove('active'));
    tasksDueCard.classList.add('active');
    updateContentView();
  };

  const handleMessagesClick = () => {
    currentView = 'messages';
    document.querySelectorAll('.stats-card').forEach(card => card.classList.remove('active'));
    unreadMessagesCard.classList.add('active');
    updateContentView();
  };

  // Remove existing event listeners to prevent duplicates
  activeProjectsCard.removeEventListener('click', handleActiveProjectsClick);
  tasksDueCard.removeEventListener('click', handleTasksDueClick);
  unreadMessagesCard.removeEventListener('click', handleMessagesClick);

  // Add event listeners
  activeProjectsCard.addEventListener('click', handleActiveProjectsClick);
  tasksDueCard.addEventListener('click', handleTasksDueClick);
  unreadMessagesCard.addEventListener('click', handleMessagesClick);
};
  
  tasksDueCard.addEventListener('click', () => {
  currentView = 'tasks';
  document.querySelectorAll('.stats-card').forEach(card => card.classList.remove('active'));
  tasksDueCard.classList.add('active');
  updateContentView();
});

const viewProject = (projectId) => {
    console.log(`Viewing project ${projectId}`);
    // In a real app, this would navigate to a project detail page or show a modal
    alert(`Viewing project ${projectId}`);
};

// Data Fetching Functions
const fetchDashboardData = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = 'login.html';
        return null;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/dashboard`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

         if (response.status === 401) {
            localStorage.removeItem('authToken');
            window.location.href = 'login.html';
            return null;
            }

        if (!response.ok) {
            // Get more details from the response if available
            let errorMsg = `HTTP error! status: ${response.status}`;
            try {
                const errorData = await response.json();
                if (errorData.error) {
                    errorMsg += ` - ${errorData.error}`;
                }
            } catch (e) {
                // Ignore JSON parsing errors
            }
            throw new Error(errorMsg);
        }

        const result = await response.json();
        console.log('Dashboard data received:', result.data); // Log before returning
        return result.data;

    } catch (error) {
        console.error('Dashboard fetch error:', error);
        showError('Failed to load dashboard data');
        return {
            stats: { activeProjects: 0, dueTasks: 0, unreadMessages: 0 },
            projects: [],
            activities: []
            };
    }
};

const showError = (message) => {
    const errorAlert = document.createElement('div');
    errorAlert.className = 'alert alert-danger mb-4';
    errorAlert.innerHTML = `
        ${message}
        <button class="btn btn-sm btn-warning ms-2" onclick="window.location.reload()">
            Reload
        </button>
    `;
    mainContent.prepend(errorAlert);
};

// Update the tableHead selector
const updateContentView = () => {
    if (!window.dashboardData) {
        console.warn('Dashboard data is not loaded yet');
        return;
    }
    
    const projectsCardTitle = document.querySelector('#projects-card');
    // Corrected selector - targets thead inside the table
    const tableHead = document.querySelector('.table-responsive table thead tr');
    
    if (currentView === 'projects') {
        if (projectsCardTitle) projectsCardTitle.textContent = 'Recent Projects';
        if (tableHead) {
            tableHead.innerHTML = `
                <th>Project</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Due Date</th>
                <th>Action</th>
            `;
        }
        loadProjectsTable(window.dashboardData.projects);
    } else if (currentView === 'tasks') {
        if (projectsCardTitle) projectsCardTitle.textContent = 'Due Tasks';
        if (tableHead) {
            tableHead.innerHTML = `
                <th>Project</th>
                <th>Task</th>
                <th>Status</th>
                <th>Due Date</th>
            `;
        }
        loadTasksTable(window.dashboardData.tasks);
    } else if (currentView === 'messages') {
        if (projectsCardTitle) projectsCardTitle.textContent = 'Your Messages';
        if (tableHead) {
            tableHead.innerHTML = `
                <th>Subject</th>
                <th>Date</th>
                <th>Message</th>
            `;
        }
        loadMessagesTable(window.dashboardData.messages);
    }
};

// Initialization
const initDashboard = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    try {
        // Initialize sidebar state
        const isDesktop = window.innerWidth > 992;
        const isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
        
        if (isDesktop && isCollapsed) {
            sidebar.classList.add('collapsed');
            document.querySelector('.collapse-toggle i').className = 'bi-chevron-right';
        } else if (!isDesktop) {
            sidebar.classList.remove('expanded');
            document.querySelector('.collapse-toggle i').className = 'bi-chevron-right';
        }

        // Show loading states
        document.getElementById('projects-table').innerHTML = '<tr><td colspan="5">Loading data...</td></tr>';
        document.getElementById('activity-feed').innerHTML = '<div>Loading activity...</div>';

        // Load dashboard data
        const dashboardData = await fetchDashboardData();
        if (!dashboardData) return;

        // Store dashboard data globally
        window.dashboardData = dashboardData;

        console.log('Activities data:', dashboardData.activities);  // remove later
        loadActivityFeed(dashboardData.activities);

        showSection('dashboard', document.querySelector('#sidebar a.active'));

        // Load saved theme preference
        const savedTheme = localStorage.getItem('themePreference') || 'dark';
        document.body.setAttribute("data-bs-theme", savedTheme);
        themeIcon.className = savedTheme === "dark" ? "bi bi-moon-stars" : "bi bi-sun";

        // Add form handlers
        document.getElementById('account-form')?.addEventListener('submit', handleAccountFormSubmit);
        document.getElementById('avatar-upload')?.addEventListener('change', handleAvatarUpload);
        document.getElementById('payment-details-form')?.addEventListener('submit', handlePaymentFormSubmit);
        // Update UI with data
        clientNameEl.textContent = dashboardData.clientName;
        activeProjectsEl.textContent = dashboardData.stats.activeProjects;
        dueTasksEl.textContent = dashboardData.stats.dueTasks;
        unreadMessagesEl.textContent = dashboardData.stats.unreadMessages;

        // Set initial view state
        currentView = 'projects';

        // Initialize table headers
        const tableHead = document.querySelector('#projects-table thead tr');
        if (tableHead) {
            tableHead.innerHTML = `
                <th>Project</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Due Date</th>
                <th>Action</th>
            `;
        }

        // Initialize card interactivity
        addStatsCardInteractivity();
        updateContentView();

        // Set initial active card state
        activeProjectsCard.classList.add('active');
        tasksDueCard.classList.remove('active');

        // Load initial content
        activeProjectsCard.classList.add('active');
        tasksDueCard.classList.remove('active');
        unreadMessagesCard.classList.remove('active');

        if (!dashboardData.activities) {
            console.warn('Activities data is missing from API response');
            dashboardData.activities = []; // Set default value
            }
    } catch (error) {
        console.error('Dashboard initialization failed:', error);
        showError('Failed to load dashboard. Please try again.');
        setTimeout(() => window.location.reload(), 3000);
    }
};

// Event Listeners
document.addEventListener('click', handleSidebarClickOutside);
window.addEventListener('resize', () => {
    if (window.innerWidth > 992) {
        sidebar.classList.remove('expanded');
        const isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
        const chevron = document.querySelector('.collapse-toggle i');
        chevron.className = isCollapsed ? 'bi-chevron-right' : 'bi-chevron-left';
    } else {
        sidebar.classList.remove('collapsed');
    }
});

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initDashboard);

// Account Section Functions
// In dashboard.js, update the loadAccountData function
const loadAccountData = async () => {
    try {
        console.log('Fetching account data...'); // Debug log
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/user`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error('Failed to load account data');
        
        const data = await response.json();
        console.log('Account data received:', data); // Debug log
        
        const { user } = data;
        
        // Update account info
        document.getElementById('account-name').textContent = `${user.firstName} ${user.lastName}`;
        document.getElementById('account-email').textContent = user.email;
        document.getElementById('first-name').value = user.firstName;
        document.getElementById('last-name').value = user.lastName;
        document.getElementById('email').value = user.email;
        
        // Debug logs for dates
        console.log('Created at:', user.createdAt);
        console.log('Last login:', user.lastLogin);
        
        // Format and display dates
        if (user.createdAt) {
            const joinDate = new Date(user.createdAt);
            document.getElementById('member-since').textContent = joinDate.toLocaleDateString('en-US', {
                year: 'numeric', 
                month: 'short'
            });
        } else {
            console.warn('No created_at date received');
        }
        
        if (user.lastLogin) {
            document.getElementById('last-login').textContent = formatTimeAgo(user.lastLogin);
        } else {
            console.warn('No last_login date received');
        }
        
        // Update profile pic if available
        const profilePic = document.getElementById('profile-pic');
        // In loadAccountData function:
         if (user.profilePic) {
         // Construct the proper URL
        let profilePicUrl;
    
         // Check if it's already a full URL (for Google/Facebook avatars)
         if (user.profilePic.startsWith('http')) {
             profilePicUrl = user.profilePic;
         } 
        // Check if it's a relative path (our uploaded avatars)
        else {
        // For local development, prepend the API base URL
        profilePicUrl = `${API_BASE_URL}${user.profilePic}`;
        } 
    
    console.log('Setting profile pic URL:', profilePicUrl);
    profilePic.src = profilePicUrl;
    
    // Add error handling for the image
    profilePic.onerror = function() {
        console.error('Failed to load profile image:', profilePicUrl);
        // Fallback to initials
        const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;
        profilePic.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=random`;
    };
}
        
    } catch (error) {
        console.error('Error loading account data:', error);
        showError('Failed to load account information');
    }
};

// Update the handleAccountFormSubmit function
const handleAccountFormSubmit = async (e) => {
    e.preventDefault();
    
    // Get form values
    const firstName = document.getElementById('first-name').value;
    const lastName = document.getElementById('last-name').value;
    const email = document.getElementById('email').value;
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    // Validate form data
    if (!firstName || !lastName || !email) {
        showAlert('danger', 'First name, last name, and email are required');
        return;
    }

    // Require current password for any changes
    if (!currentPassword) {
        showAlert('danger', 'Current password is required to make changes');
        return;
    }

    // Check if new password is being set
    if (newPassword || confirmPassword) {
        if (newPassword !== confirmPassword) {
            showAlert('danger', 'New passwords do not match');
            return;
        }
        if (newPassword.length < 8) {
            showAlert('danger', 'New password must be at least 8 characters');
            return;
        }
    }

    try {
        const token = localStorage.getItem('authToken');
        
        // Verify current password first
        const verifyResponse = await fetch(`${API_BASE_URL}/verify-password`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                currentPassword
            })
        });

        const verifyData = await verifyResponse.json();
        
        if (!verifyData.success) {
            throw new Error(verifyData.error || 'Current password is incorrect');
        }

        // Update profile information
        const profileResponse = await fetch(`${API_BASE_URL}/update-profile`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                firstName,
                lastName,
                email,
                currentPassword // Send current password for verification
            })
        });

        const profileData = await profileResponse.json();
        
        if (!profileData.success) {
            throw new Error(profileData.error || 'Profile update failed');
        }

        // If new password was provided, change password
        if (newPassword) {
            const passwordResponse = await fetch(`${API_BASE_URL}/change-password`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            });

            const passwordData = await passwordResponse.json();
            
            if (!passwordData.success) {
                throw new Error(passwordData.error || 'Password change failed');
            }
        }

        // Show success message
        showAlert('success', 'Profile updated successfully!');
        
        // Update displayed name
        document.getElementById('account-name').textContent = `${firstName} ${lastName}`;
        
        // Clear password fields
        document.getElementById('current-password').value = '';
        document.getElementById('new-password').value = '';
        document.getElementById('confirm-password').value = '';
        
        // Reload account data to ensure UI is up-to-date
        loadAccountData();
    } catch (error) {
        console.error('Error updating profile:', error);
        showAlert('danger', error.message);
    }
};

// Update the resetForm function to properly reset the form
const resetForm = () => {
    if (confirm('Are you sure you want to reset all changes?')) {
        // Clear password fields
        document.getElementById('current-password').value = '';
        document.getElementById('new-password').value = '';
        document.getElementById('confirm-password').value = '';
        
        // Reload original account data
        loadAccountData();
    }
};

// Helper function to show alerts
function showAlert(type, message) {
    // Remove any existing alerts first
    const existingAlerts = document.querySelectorAll('.account-alert');
    existingAlerts.forEach(alert => alert.remove());

    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show mt-3 account-alert`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    // Insert the alert at the top of the card body
    const cardBody = document.querySelector('#account-content .card-body');
    if (cardBody) {
        cardBody.prepend(alertDiv);
        
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            const bsAlert = bootstrap.Alert.getOrCreateInstance(alertDiv);
            bsAlert.close();
        }, 5000);
    }
}

const confirmDeleteAccount = () => {
    if (confirm('Are you sure you want to delete your account? This cannot be undone.')) {
        deleteAccount();
    }
};

const deleteAccount = async () => {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/delete-account`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        
        if (data.success) {
            localStorage.removeItem('authToken');
            alert('Your account has been deleted successfully.');
            window.location.href = 'index.html';
        } else {
            throw new Error(data.error || 'Account deletion failed');
        }
    } catch (error) {
        console.error('Error deleting account:', error);
        alert(error.message);
    }
};

const viewSessions = () => {
    alert('Active sessions feature will be implemented soon');
};


const showSection = (id, element) => {
    document.querySelectorAll("#sidebar a").forEach(link => link.classList.remove("active"));
    document.querySelectorAll(".section-content").forEach(section => section.style.display = 'none');
    
    if (element) element.classList.add("active");
    
    const section = document.getElementById(`${id}-content`);
    if (section) {
        section.style.display = 'block';
        
        // Load data when specific sections are shown
        if (id === 'account') {
        loadAccountData();
        } else if (id === 'payments') {
        loadPaymentData();
        }
    }
};


// Avatar upload handler
// In dashboard.js, update the handleAvatarUpload function
const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Client-side validation
    const validImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validImageTypes.includes(file.type)) {
        showAlert('danger', 'Invalid file type. Only JPG, PNG, GIF, and WEBP are allowed.');
        return;
    }

    // Client-side size check (2MB)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
        showAlert('danger', 'File size too large. Maximum 2MB allowed.');
        return;
    }

    try {
        const formData = new FormData();
        formData.append('avatar', file);
        
        const token = localStorage.getItem('authToken');
        if (!token) {
            showAlert('danger', 'Authentication required. Please log in again.');
            return;
        }

        const response = await fetch(`${API_BASE_URL}/api/upload-avatar`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
                // Don't set Content-Type - browser will set multipart/form-data
            },
            body: formData
        });

        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || `Upload failed: ${response.statusText}`);
        }

        // Update profile picture with cache busting
        const profilePic = document.getElementById('profile-pic');
        const avatarUrl = data.avatarUrl.startsWith('/') 
            ? `${API_BASE_URL}${data.avatarUrl}`
            : data.avatarUrl;
            
        profilePic.src = `${avatarUrl}?t=${Date.now()}`;
        
        showAlert('success', 'Profile picture updated successfully!', 3000);

    } catch (error) {
        console.error('Avatar upload error:', error);
        const errorMessage = error.message.includes('Failed to fetch')
            ? 'Network error - please check your connection'
            : error.message;
            
        showAlert('danger', `Upload failed: ${errorMessage}`);
    }
};

// Payment System Functions
const loadPaymentData = async () => {
  try {
    const token = localStorage.getItem('authToken');
    const response = await fetch(`${API_BASE_URL}/dashboard`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) throw new Error('Failed to load payment data');
    
    const data = await response.json();
    
    // Populate project dropdown
    const projectSelect = document.getElementById('payment-project');
    projectSelect.innerHTML = '<option value="" selected disabled>Choose a project</option>';
    
    if (data.data && data.data.projects) {
      data.data.projects.forEach(project => {
        const option = document.createElement('option');
        option.value = project.id;
        option.textContent = project.name;
        projectSelect.appendChild(option);
      });
    }
    
    // Pre-fill user details
    const userResponse = await fetch(`${API_BASE_URL}/user`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (userResponse.ok) {
      const userData = await userResponse.json();
      document.getElementById('payment-fullname').value = `${userData.user.firstName} ${userData.user.lastName}`;
      document.getElementById('payment-email').value = userData.user.email;
    }
    
  } catch (error) {
    console.error('Error loading payment data:', error);
    showAlert('danger', 'Failed to load payment information');
  }
};

const handlePaymentFormSubmit = async (e) => {
  e.preventDefault();
  
  const fullName = document.getElementById('payment-fullname').value;
  const email = document.getElementById('payment-email').value;
  const projectId = document.getElementById('payment-project').value;
  const projectName = document.getElementById('payment-project').options[document.getElementById('payment-project').selectedIndex].text;
  
  if (!fullName || !email || !projectId) {
    showAlert('danger', 'Please fill all fields');
    return;
  }
  
  // Show step 2
  document.getElementById('payment-form-step1').style.display = 'none';
  document.getElementById('payment-form-step2').style.display = 'block';
  document.getElementById('payment-project-name').textContent = projectName;
};

const backToPaymentStep1 = () => {
  document.getElementById('payment-form-step2').style.display = 'none';
  document.getElementById('payment-form-step1').style.display = 'block';
};

const copyUpiId = () => {
  const upiId = 'abhishekrwt15@oksbi';
  navigator.clipboard.writeText(upiId).then(() => {
    const tooltip = new bootstrap.Tooltip(document.querySelector('[onclick="copyUpiId()"]'), {
      title: 'Copied!',
      trigger: 'manual'
    });
    tooltip.show();
    setTimeout(() => tooltip.hide(), 1000);
  });
};


// Payment method click handlers



// Generic alert function
function showAlert(type, message, duration = 5000) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show mt-3`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;

    const container = document.querySelector('#account-content .card-body');
    container.prepend(alertDiv);

    // Auto-dismiss
    if (duration) {
        setTimeout(() => {
            const bsAlert = bootstrap.Alert.getOrCreateInstance(alertDiv);
            bsAlert.close();
        }, duration);
    }
}


// Event listener setup
document.getElementById('avatar-upload').addEventListener('change', handleAvatarUpload);


// Make new functions available globally
window.confirmDeleteAccount = confirmDeleteAccount;
window.viewSessions = viewSessions;
window.resetForm = resetForm;
window.toggleCollapse = toggleCollapse;
window.toggleTheme = toggleTheme;
window.showSection = showSection;
window.logout = logout;
window.viewProject = viewProject;