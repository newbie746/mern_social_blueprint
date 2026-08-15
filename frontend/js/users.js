import { apiAuth, apiUsers } from './api.js';

let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Authenticate & Setup
    try {
        const res = await apiAuth.getProfile();
        currentUser = res.data;
    } catch (error) {
        window.location.href = 'index.html';
        return;
    }

    // Logout
    document.getElementById('logout-btn').addEventListener('click', async () => {
        try {
            await apiAuth.logout();
            localStorage.removeItem('user');
            localStorage.removeItem('authToken');
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Logout failed', error);
        }
    });

    // 2. Setup Search
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');

    searchBtn.addEventListener('click', () => {
        loadUsers(searchInput.value.trim());
    });

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            loadUsers(searchInput.value.trim());
        }
    });

    // 3. Load all users initially
    loadUsers();
});

async function loadUsers(searchQuery = '') {
    const container = document.getElementById('users-container');
    try {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); grid-column: 1 / -1;">Loading users...</p>';
        const res = await apiUsers.getUsers(searchQuery);
        const users = res.data;
        
        container.innerHTML = ''; // Clear loading text
        
        if (!users || users.length === 0) {
            container.innerHTML = `<div class="glass-panel" style="padding: 2rem; text-align: center; grid-column: 1 / -1;">
                ${searchQuery ? `No users found matching "${searchQuery}".` : 'No users found.'}
            </div>`;
            return;
        }

        users.forEach(user => {
            // Don't show the current logged-in user in the "find users" list
            if (user._id === currentUser._id) return;

            const template = document.getElementById('user-template');
            const clone = template.content.cloneNode(true);
            
            clone.querySelector('.avatar').textContent = user.username.charAt(0).toUpperCase();
            clone.querySelector('.user-name').textContent = user.username;
            clone.querySelector('.user-email').textContent = user.email;
            const viewBtn = clone.querySelector('.view-profile-btn');
            viewBtn.href = '#';
            viewBtn.addEventListener('click', (e) => {
                e.preventDefault();
                localStorage.setItem('targetProfileId', user._id);
                window.location.href = 'profile.html';
            });
            
            container.appendChild(clone);
        });
        
        if (container.children.length === 0) {
             container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); grid-column: 1 / -1;">You are the only user on the platform right now!</p>';
        }

    } catch (error) {
        container.innerHTML = '<p class="error-message" style="grid-column: 1 / -1;">Failed to load users. Please try again later.</p>';
        console.error(error);
    }
}
