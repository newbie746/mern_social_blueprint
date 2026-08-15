import { apiAuth, apiPosts } from './api.js';

let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    // 1. Authenticate & Setup
    try {
        const res = await apiAuth.getProfile();
        currentUser = res.data;
        
        // Update Sidebar
        document.getElementById('sidebar-username').textContent = currentUser.username;
        document.getElementById('sidebar-email').textContent = currentUser.email;
    } catch (error) {
        // Not logged in, redirect to login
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

    // 2. Load Feed Posts
    loadFeed();

    // 3. Create Post
    const createPostForm = document.getElementById('create-post-form');
    createPostForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const textInput = document.getElementById('post-text');
        const text = textInput.value;
        const btn = createPostForm.querySelector('button');

        try {
            btn.disabled = true;
            btn.textContent = 'Posting...';
            
            const newPost = await apiPosts.createPost(text);
            textInput.value = '';
            
            // Reload feed to see the new post (simplest approach)
            loadFeed();
        } catch (error) {
            alert(error.message || 'Failed to create post');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Post';
        }
    });
});

async function loadFeed() {
    const container = document.getElementById('posts-container');
    try {
        const res = await apiPosts.getFeed();
        // The backend returns { page, limit, count, posts: [...] }
        const posts = res.data.posts;
        
        container.innerHTML = ''; // Clear loading text
        
        if (!posts || posts.length === 0) {
            container.innerHTML = '<div class="glass-panel" style="padding: 2rem; text-align: center;">No posts yet. Start following people or create a post!</div>';
            return;
        }

        posts.forEach(post => {
            const postEl = createPostElement(post);
            container.appendChild(postEl);
        });
    } catch (error) {
        container.innerHTML = '<p class="error-message">Failed to load feed. Please try again later.</p>';
        console.error(error);
    }
}

function createPostElement(post) {
    const template = document.getElementById('post-template');
    const clone = template.content.cloneNode(true);
    const postCard = clone.querySelector('.post-card');
    
    postCard.dataset.id = post._id;
    
    // Author & Content
    clone.querySelector('.post-author').textContent = post.user.username;
    const authorLink = clone.querySelector('.post-author');
    authorLink.href = '#';
    authorLink.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.setItem('targetProfileId', post.user._id);
        window.location.href = 'profile.html';
    });
    clone.querySelector('.post-avatar').textContent = post.user.username.charAt(0).toUpperCase();
    
    const date = new Date(post.createdAt);
    clone.querySelector('.post-date').textContent = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    clone.querySelector('.post-content').textContent = post.text;
    
    // Delete Button (only show if current user is author)
    if (currentUser && post.user._id === currentUser._id) {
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

    // Likes
    const likeBtn = clone.querySelector('.like-btn');
    const likeIcon = clone.querySelector('.like-icon');
    const likeCount = clone.querySelector('.like-count');
    
    likeCount.textContent = post.likes.length;
    const isLiked = currentUser && post.likes.includes(currentUser._id);
    if (isLiked) {
        likeBtn.classList.add('liked');
        likeIcon.textContent = '♥';
    }

    likeBtn.addEventListener('click', async () => {
        try {
            const res = await apiPosts.toggleLike(post._id);
            // Toggle local state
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
        } catch(err) {
            console.error('Like failed', err);
        }
    });

    // Comments
    const commentToggleBtn = clone.querySelector('.comment-toggle-btn');
    const commentCount = clone.querySelector('.comment-count');
    const commentsSection = clone.querySelector('.comments-section');
    const commentsList = clone.querySelector('.comments-list');
    
    commentCount.textContent = post.comments.length;
    
    // Render comments initially
    post.comments.forEach(comment => {
        commentsList.appendChild(createCommentElement(comment));
    });

    commentToggleBtn.addEventListener('click', () => {
        commentsSection.classList.toggle('hidden');
    });

    // Add comment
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
            
            // Assume the response returns the updated post or we can just push local
            // For simplicity, we just reload the feed or inject a temporary comment element
            // Let's create a local comment object
            const newComment = {
                user: { username: currentUser.username }, // Mock user structure based on how we display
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

    return clone;
}

function createCommentElement(comment) {
    const template = document.getElementById('comment-template');
    const clone = template.content.cloneNode(true);
    
    const username = comment.user && comment.user.username ? comment.user.username : 'Unknown';
    clone.querySelector('.avatar').textContent = username.charAt(0).toUpperCase();
    clone.querySelector('strong').textContent = username;
    clone.querySelector('.comment-text').textContent = comment.text;
    
    return clone;
}
