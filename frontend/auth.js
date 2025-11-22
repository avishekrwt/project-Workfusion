import { initializeApp } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/11.8.1/firebase-auth.js";
// Enhanced login handler with loading state
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const loginBtn = e.target.querySelector('button[type="submit"]');
  const btnText = loginBtn.querySelector('#loginBtnText');
  const spinner = loginBtn.querySelector('#loginSpinner');

  // UI feedback
  btnText.textContent = 'Logging in...';
  spinner.classList.remove('d-none');
  loginBtn.disabled = true;

  try {
    const response = await fetch('http://localhost:3001/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Login failed');
    }

    const data = await response.json();

    if (data.success) {
      localStorage.setItem('authToken', data.token);
      // Show success feedback before redirect
      btnText.textContent = 'Success! Redirecting...';
      setTimeout(() => {
        window.location.href = 'dashboard.html';
        if (window.updateNavbarAuthState) {
          window.updateNavbarAuthState();
        }
      }, 1000);
    } else {
      throw new Error(data.error || 'Login failed');
    }
  } catch (error) {
    console.error('Login error:', error);
    const errorMsg = error.message === 'Failed to fetch' 
    ? 'Cannot connect to server. Please try again later.'
    : error.message || 'An error occurred during login';
  alert(errorMsg);
    // Reset button state
    btnText.textContent = 'Login';
    spinner.classList.add('d-none');
    loginBtn.disabled = false;
  }
});

 // Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyAY9MyDUmw2_Vm5qaoKppt5PdFJ1dAiFSM",
    authDomain: "login-ed84a.firebaseapp.com",
    projectId: "login-ed84a",
    storageBucket: "login-ed84a.firebasestorage.app",
    messagingSenderId: "224716040656",
    appId: "1:224716040656:web:10b150ee2b8d8f4e65f1d5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = 'en';
const provider = new GoogleAuthProvider();

// Enhanced Google login handler
const googleLoginBtn = document.getElementById('googleLoginBtn');
if (googleLoginBtn) {
  let originalText;
  googleLoginBtn.addEventListener('click', async () => {
    try {
      // Show loading state
      googleLoginBtn.disabled = true;
      const btnText = googleLoginBtn.querySelector('span') || googleLoginBtn;
      const originalText = btnText.textContent;
      btnText.textContent = 'Signing in with Google...';
      
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Send user data to your server for verification
      const response = await fetch('http://localhost:3001/api/google-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          email: user.email,
          name: user.displayName,
          googleId: user.uid,
          profilePic: user.photoURL
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Google login failed');
      }

      const data = await response.json();
      
      if (data.success) {
        localStorage.setItem('authToken', data.token);
        // Show success feedback before redirect
        btnText.textContent = 'Success! Redirecting...';
        setTimeout(() => {
          window.location.href = 'dashboard.html';
          if (window.updateNavbarAuthState) {
            window.updateNavbarAuthState();
          }
        }, 1000);
      } else {
        throw new Error(data.error || 'Access denied. Please contact support.');
      }
    } catch (error) {
      console.error('Google login error:', error);
      const errorMsg = error.message === 'Failed to fetch' 
        ? 'Cannot connect to server. Please try again later.'
        : error.message || 'An error occurred during Google login';
      
      alert(errorMsg);
      
      // Reset button state
      const btnText = googleLoginBtn.querySelector('span') || googleLoginBtn;
      btnText.textContent = originalText || 'Continue with Google';
      googleLoginBtn.disabled = false;
    }
  });
}

// Check authentication on page load
document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('authToken');
  if (token && (window.location.pathname.includes('login.html') )) {
    window.location.href = 'dashboard.html';
  }
});