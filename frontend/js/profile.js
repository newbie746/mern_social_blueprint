import { apiAuth, apiUsers, apiPosts } from './api.js';

let currentUser = null;
let profileUser = null;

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

    // Determine which profile to show (via query param ?id=...)
    const urlParams = new URLSearchParams(window.location.search);
    let targetUserId = urlParams.get('id');
    
    if (!targetUserId) {
        targetUserId = localStorage.getItem('targetProfileId');
        localStorage.removeItem('targetProfileId'); // Clear it after reading
    }

    await loadProfile(targetUserId || currentUser._id);
});

async function loadProfile(userId) {
    try {
        // Fetch User Info
        const res = await apiUsers.getUserById(userId);
        profileUser = res.data;

        // Fetch User Posts
        const postsRes = await apiPosts.getUserPosts(userId);
        const posts = postsRes.data;

        renderProfileInfo();
        renderProfileActions();
        renderUserPosts(posts);

    } catch (error) {
        console.error(error);
        alert('Failed to load profile');
    }
}

function renderProfileInfo() {
    document.getElementById('profile-avatar').textContent = profileUser.username.charAt(0).toUpperCase();
    document.getElementById('profile-username').textContent = profileUser.username;
    document.getElementById('profile-email').textContent = profileUser.email;
    document.getElementById('profile-bio').textContent = profileUser.bio || 'No bio provided.';
    document.getElementById('followers-count').textContent = profileUser.followers.length;
    document.getElementById('following-count').textContent = profileUser.following.length;
}

function renderProfileActions() {
    const actionsContainer = document.getElementById('profile-actions');
    actionsContainer.innerHTML = '';

    if (currentUser._id === profileUser._id) {
        // This is my own profile
        const editBtn = document.createElement('button');
        editBtn.className = 'btn btn-secondary';
        editBtn.textContent = 'Edit Profile';
        editBtn.addEventListener('click', openEditModal);
        actionsContainer.appendChild(editBtn);
    } else {
        // This is someone else's profile
        const isFollowing = currentUser.following.includes(profileUser._id);
        const followBtn = document.createElement('button');
        
        if (isFollowing) {
            followBtn.className = 'btn btn-secondary';
            followBtn.textContent = 'Unfollow';
            followBtn.addEventListener('click', async () => {
                try {
                    await apiUsers.unfollow(profileUser._id);
                    // Update local state and re-render
                    currentUser.following = currentUser.following.filter(id => id !== profileUser._id);
                    profileUser.followers = profileUser.followers.filter(id => id !== currentUser._id);
                    renderProfileInfo();
                    renderProfileActions();
                } catch(err) {
                    alert('Failed to unfollow');
                }
            });
        } else {
            followBtn.className = 'btn btn-primary';
            followBtn.textContent = 'Follow';
            followBtn.addEventListener('click', async () => {
                try {
                    await apiUsers.follow(profileUser._id);
                    // Update local state and re-render
                    currentUser.following.push(profileUser._id);
                    profileUser.followers.push(currentUser._id);
                    renderProfileInfo();
                    renderProfileActions();
                } catch(err) {
                    alert('Failed to follow');
                }
            });
        }
        
        actionsContainer.appendChild(followBtn);
    }
}

function renderUserPosts(posts) {
    const container = document.getElementById('user-posts-container');
    container.innerHTML = '';

    if (posts.length === 0) {
        container.innerHTML = '<div class="glass-panel" style="padding: 2rem; text-align: center;">No posts yet.</div>';
        return;
    }

    posts.forEach(post => {
        const template = document.getElementById('post-template');
        const clone = template.content.cloneNode(true);
        const postCard = clone.querySelector('.post-card');
        
        clone.querySelector('.post-author').textContent = profileUser.username;
        clone.querySelector('.post-avatar').textContent = profileUser.username.charAt(0).toUpperCase();
        
        const date = new Date(post.createdAt);
        clone.querySelector('.post-date').textContent = date.toLocaleDateString();
        clone.querySelector('.post-content').textContent = post.text;
        
        // Delete Button (only show if current user is author)
        if (currentUser && post.user && post.user._id === currentUser._id) {
            const deleteBtn = clone.querySelector('.delete-btn');
            deleteBtn.classList.remove('hidden');
            deleteBtn.addEventListener('click', async () => {
                if(confirm('Delete this post?')) {
                    try {
                        await apiPosts.deletePost(post._id);
                        postCard.remove();
                    } catch(err) {
                        alert('Failed to delete post');
                    }
                }
            });
        }
        
        const likeBtn = clone.querySelector('.like-btn');
        const likeIcon = clone.querySelector('.like-icon');
        const likeCount = clone.querySelector('.like-count');
        
        likeCount.textContent = post.likes.length;
        if (post.likes.includes(currentUser._id)) {
            likeBtn.classList.add('liked');
            likeIcon.textContent = '♥';
        }
        
        likeBtn.addEventListener('click', async () => {
            try {
                const res = await apiPosts.toggleLike(post._id);
                
                const wasLiked = likeBtn.classList.contains('liked');
                if (wasLiked) {
                    likeBtn.classList.remove('liked');
                    likeIcon.textContent = '♡';
                    likeCount.textContent = parseInt(likeCount.textContent) - 1;
                } else {
                    likeBtn.classList.add('liked');
                    likeIcon.textContent = '♥';
                    likeCount.textContent = parseInt(likeCount.textContent) + 1;
                }
            } catch (err) {
                console.error('Like failed', err);
            }
        });

        // Comments
        const commentToggleBtn = clone.querySelector('.comment-toggle-btn');
        const commentCount = clone.querySelector('.comment-count');
        const commentsSection = clone.querySelector('.comments-section');
        const commentsList = clone.querySelector('.comments-list');
        
        commentCount.textContent = post.comments.length;
        
        post.comments.forEach(comment => {
            commentsList.appendChild(createCommentElement(comment));
        });

        commentToggleBtn.addEventListener('click', () => {
            commentsSection.classList.toggle('hidden');
        });

        const commentForm = clone.querySelector('.comment-form');
        commentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = commentForm.querySelector('input');
            const text = input.value;
            const submitBtn = commentForm.querySelector('button');

            try {
                submitBtn.disabled = true;
                const res = await apiPosts.addComment(post._id, text);
                input.value = '';
                
                const newComment = {
                    user: { username: currentUser.username },
                    text: text
                };
                commentsList.appendChild(createCommentElement(newComment));
                commentCount.textContent = parseInt(commentCount.textContent) + 1;
            } catch(err) {
                alert('Failed to post comment');
            } finally {
                submitBtn.disabled = false;
            }
        });

        container.appendChild(clone);
    });
}

// Edit Profile Modal Logic
const editModal = document.getElementById('edit-profile-modal');
const editForm = document.getElementById('edit-profile-form');
const cancelBtn = document.getElementById('cancel-edit-btn');
const bioInput = document.getElementById('edit-bio');

function openEditModal() {
    bioInput.value = profileUser.bio || '';
    editModal.classList.remove('hidden');
}

cancelBtn.addEventListener('click', () => {
    editModal.classList.add('hidden');
});

editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newBio = bioInput.value;
    const btn = editForm.querySelector('button[type="submit"]');
    
    try {
        btn.disabled = true;
        btn.textContent = 'Saving...';
        const res = await apiAuth.updateProfile({ bio: newBio });
        
        // Update local state and hide modal
        profileUser = res.data;
        renderProfileInfo();
        editModal.classList.add('hidden');
    } catch (err) {
        alert(err.message || 'Failed to update profile');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save Changes';
    }
});

function createCommentElement(comment) {
    const template = document.getElementById('comment-template');
    const clone = template.content.cloneNode(true);
    
    const username = comment.user && comment.user.username ? comment.user.username : 'Unknown';
    clone.querySelector('.avatar').textContent = username.charAt(0).toUpperCase();
    clone.querySelector('strong').textContent = username;
    clone.querySelector('.comment-text').textContent = comment.text;
    
    return clone;
}
