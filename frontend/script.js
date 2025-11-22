// Back to Top Button functionality
const backToTopButton = document.getElementById('back-to-top');
const navbar = document.querySelector('.navbar');

// Initially hide the back-to-top button
backToTopButton.style.display = 'none';

// Show/hide back-to-top button and add/remove scrolled class based on scroll position
window.addEventListener('scroll', () => {
    // Show/hide back-to-top button
    if (window.scrollY > 300) {
        backToTopButton.style.display = 'block';
    } else {
        backToTopButton.style.display = 'none';
    }

    // Add/remove scrolled class to navigation
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// Smooth scroll to top when back-to-top button is clicked
backToTopButton.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Function to animate the numbers
function animateStats() {
    const statNumbers = document.querySelectorAll('.stat-number');

    statNumbers.forEach((statNumber) => {
        const target = +statNumber.getAttribute('data-target');
        const increment = target / 100;
        let count = 0;

        const updateNumber = () => {
            if (count < target) {
                count += increment;
                statNumber.textContent = Math.ceil(count);
                requestAnimationFrame(updateNumber);
            } else {
                statNumber.textContent = target + "+";
            }
        };

        updateNumber();
    });
}

// Trigger the animation when the stats section is in view
const statsSection = document.querySelector('.stats-section');
if (statsSection) {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    animateStats();
                    observer.unobserve(statsSection);
                }
            });
        },
        { threshold: 0.5 }
    );

    observer.observe(statsSection);
}

// Contact Form Functionality
function sendMail() {
    const firstName = document.getElementById('first-name')?.value;
    const lastName = document.getElementById('last-name')?.value;
    const email = document.getElementById('email')?.value;
    const message = document.getElementById('message')?.value;

    if (!firstName || !lastName || !email || !message) {
        alert('Please fill in all fields');
        return;
    }

    const fullName = `${firstName} ${lastName}`;

    const templateParams = {
        'full-name': fullName,
        'email': email,
        'message': message
    };

    // Make sure emailjs is properly initialized before using it
    if (typeof emailjs !== 'undefined') {
        emailjs.send('service_4vdphvj', 'template_4ijwdjh', templateParams)
            .then(function(response) {
                console.log('SUCCESS!', response.status, response.text);
                alert('Message sent successfully!');
                clearForm();
            }, function(error) {
                console.log('FAILED...', error);
                alert('Failed to send message. Please try again.');
            });
    } else {
        console.error('EmailJS is not loaded');
        alert('Email service is not available. Please try again later.');
    }
}

function clearForm() {
    const firstName = document.getElementById('first-name');
    const lastName = document.getElementById('last-name');
    const email = document.getElementById('email');
    const message = document.getElementById('message');

    if (firstName) firstName.value = '';
    if (lastName) lastName.value = '';
    if (email) email.value = '';
    if (message) message.value = '';
}


// Check auth status and update UI
function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const authLinks = document.getElementById('authLinks');
    const userLinks = document.getElementById('userLinks');
    const logoutBtn = document.getElementById('logoutBtn');
  
    if (token && authLinks && userLinks) {
      authLinks.style.display = 'none';
      userLinks.style.display = 'block';
      
      if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
          e.preventDefault();
          localStorage.removeItem('authToken');
          window.location.href = 'index.html';
        });
      }
    }
  }
  
  // Call on page load
  document.addEventListener('DOMContentLoaded', checkAuthStatus);
  
// Initialize EmailJS (add this if you haven't already in your HTML)
// <script src="https://cdn.jsdelivr.net/npm/emailjs-com@3/dist/email.min.js"></script>
// <script>emailjs.init('YOUR_USER_ID');</script>