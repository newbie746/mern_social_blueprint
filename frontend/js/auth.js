import { apiAuth } from './api.js';

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Check if user is already logged in
    try {
        const user = await apiAuth.getProfile();
        if (user && user.data) {
            // Store user info in localStorage for easy access
            localStorage.setItem('user', JSON.stringify(user.data));
            window.location.href = 'feed.html';
            return;
        }
    } catch (error) {
        // Not logged in, that's fine. Proceed to show login form.
        localStorage.removeItem('user');
    }

    // 2. Setup UI Toggle
    const loginSection = document.getElementById('login-section');
    const signupSection = document.getElementById('signup-section');
    const showSignupBtn = document.getElementById('show-signup');
    const showLoginBtn = document.getElementById('show-login');

    showSignupBtn.addEventListener('click', (e) => {
        e.preventDefault();
        loginSection.classList.add('hidden');
        signupSection.classList.remove('hidden');
    });

    showLoginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        signupSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
    });

    // 3. Handle Login
    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginError.textContent = '';
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const submitBtn = loginForm.querySelector('button');

        try {
            submitBtn.textContent = 'Logging in...';
            submitBtn.disabled = true;

            const res = await apiAuth.login({ email, password });
            
            // Support either `{ token }` or `{ data: { token } }` API responses.
            const token = res.token || res.data?.token;
            if (token) {
                localStorage.setItem('authToken', token);
            }
            localStorage.setItem('user', JSON.stringify(res.data));
            window.location.href = 'feed.html';
        } catch (error) {
            loginError.textContent = error.message || 'Failed to login';
            submitBtn.textContent = 'Log In';
            submitBtn.disabled = false;
        }
    });

    // 4. Handle Signup
    const signupForm = document.getElementById('signup-form');
    const signupError = document.getElementById('signup-error');

    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        signupError.textContent = '';
        
        const username = document.getElementById('signup-username').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        const submitBtn = signupForm.querySelector('button');

        try {
            submitBtn.textContent = 'Signing up...';
            submitBtn.disabled = true;

            const res = await apiAuth.signup({ username, email, password });
            
            const token = res.token || res.data?.token;
            if (token) {
                localStorage.setItem('authToken', token);
            }
            localStorage.setItem('user', JSON.stringify(res.data));
            window.location.href = 'feed.html';
        } catch (error) {
            signupError.textContent = error.message || 'Failed to sign up';
            submitBtn.textContent = 'Sign Up';
            submitBtn.disabled = false;
        }
    });
});
