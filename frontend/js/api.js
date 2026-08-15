// api.js - Centralized API calls to the backend

// Use the same hostname as the page.  `127.0.0.1` and `localhost` are
// different hosts to the browser, so mixing them can prevent an auth cookie
// set during login from being sent back on the feed page.
const API_BASE_URL = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost' ? 'http://127.0.0.1:5000/api' : '/api';

// Helper to make fetch requests with standard options
async function fetchApi(endpoint, options = {}) {
    // Default headers
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };

    // Support backends that return a JWT in the login response as well as
    // backends that authenticate with an HTTP-only cookie.
    const token = localStorage.getItem('authToken');
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    // Remove Content-Type if we are sending FormData (browser handles it)
    if (options.body instanceof FormData) {
        delete headers['Content-Type'];
    }

    const config = {
        ...options,
        headers,
        // credentials include cookies (required for auth token)
        credentials: 'include' 
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        
        let data;
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            data = await response.json();
        } else {
            const text = await response.text();
            throw new Error(`Expected JSON but got something else. Are you still using Live Server instead of http://localhost:5000 ? (Status: ${response.status})`);
        }
        
        if (!response.ok) {
            throw new Error(data.message || 'Something went wrong');
        }
        
        // The backend returns its payload directly (for example, a user
        // object or an array of posts), while the page scripts consume
        // responses as `response.data`. Keep that contract consistent here.
        return { data };
    } catch (error) {
        throw error;
    }
}

// Auth API
export const apiAuth = {
    login: (credentials) => fetchApi('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    signup: (userData) => fetchApi('/auth/signup', { method: 'POST', body: JSON.stringify(userData) }),
    logout: () => fetchApi('/auth/logout', { method: 'POST' }),
    getProfile: () => fetchApi('/auth/profile', { method: 'GET' }),
    updateProfile: (data) => fetchApi('/auth/profile', { method: 'PUT', body: JSON.stringify(data) })
};

// Posts API
export const apiPosts = {
    getFeed: () => fetchApi('/posts/feed', { method: 'GET' }),
    getUserPosts: (userId) => fetchApi(`/posts/user/${userId}`, { method: 'GET' }),
    createPost: (text) => fetchApi('/posts', { method: 'POST', body: JSON.stringify({ text }) }),
    deletePost: (id) => fetchApi(`/posts/${id}`, { method: 'DELETE' }),
    toggleLike: (id) => fetchApi(`/posts/${id}/like`, { method: 'PUT' }),
    addComment: (id, text) => fetchApi(`/posts/${id}/comments`, { method: 'POST', body: JSON.stringify({ text }) })
};

// Users API
export const apiUsers = {
    getUsers: (search = '') => {
        const query = search ? `?search=${encodeURIComponent(search)}` : '';
        return fetchApi(`/users${query}`, { method: 'GET' });
    },
    getUserById: (id) => fetchApi(`/users/${id}`, { method: 'GET' }),
    follow: (id) => fetchApi(`/users/follow/${id}`, { method: 'PUT' }),
    unfollow: (id) => fetchApi(`/users/unfollow/${id}`, { method: 'PUT' })
};


