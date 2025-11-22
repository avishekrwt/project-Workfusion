/**
 * components.js - Combined component loader for navbar and footer
 */

// Load navbar component
function loadNavbar() {
    fetch("navbar.html")
        .then(response => {
            if (!response.ok) throw new Error("Network response was not ok");
            return response.text();
        })
        .then(html => {
            const navbar = document.getElementById("navbar-placeholder");
            if (!navbar) return;
            navbar.innerHTML = html;

            // Check authentication status
            updateNavbarAuthState();
            
            // Highlight active link
            const currentPage = window.location.pathname.split("/").pop();
            const navLinks = navbar.querySelectorAll(".nav-link");
            navLinks.forEach(link => {
                const linkPage = link.getAttribute("href").split("/").pop();
                if (linkPage === currentPage) {
                    link.classList.add("active");
                    link.setAttribute("aria-current", "page");
                } else {
                    link.classList.remove("active");
                }
            });
        })
        .catch(error => console.error("Navbar loading error:", error));
}

// Load footer component
function loadFooter() {
    fetch("footer.html")
        .then(response => {
            if (!response.ok) throw new Error("Network response was not ok");
            return response.text();
        })
        .then(html => {
            const footer = document.getElementById("footer-placeholder");
            if (!footer) return;
            footer.innerHTML = html;
        })
        .catch(error => console.error("Footer loading error:", error));
}

// JWT parsing function
function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => 
            '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
        ).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
}

// Updated auth state function
function updateNavbarAuthState() {
    const token = localStorage.getItem('authToken');
    const authLinks = document.getElementById("authLinks");
    const userLinks = document.getElementById("userLinks");
    const logoutBtn = document.getElementById("logoutBtn");

    if (token) {
        try {
            const decoded = parseJwt(token);
            const dashboardLink = document.querySelector('a[href="dashboard.html"]');
            
            if (decoded?.role === 'admin' && dashboardLink) {
                dashboardLink.href = 'admin.html';
            }
        } catch (error) {
            console.error('JWT decode error:', error);
        }

        if (authLinks) authLinks.style.display = 'none';
        if (userLinks) userLinks.style.display = 'block';
    } else {
        if (authLinks) authLinks.style.display = 'block';
        if (userLinks) userLinks.style.display = 'none';
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            localStorage.removeItem('authToken');
            window.location.href = 'index.html';
        });
    }
}

// Initialize all components when DOM is loaded
document.addEventListener("DOMContentLoaded", function() {
    loadNavbar();
    loadFooter();
    
    // Make auth state function available globally
    window.updateNavbarAuthState = updateNavbarAuthState;
    
    // Back to top button functionality
    const backToTopButton = document.getElementById('back-to-top');
    if (backToTopButton) {
        window.addEventListener('scroll', function() {
            if (window.pageYOffset > 300) {
                backToTopButton.style.display = 'block';
            } else {
                backToTopButton.style.display = 'none';
            }
        });

        backToTopButton.addEventListener('click', function(e) {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
});