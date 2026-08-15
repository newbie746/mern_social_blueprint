import Post from '../models/post.model.js';
import User from '../models/user.model.js';

// @desc    Create a post
// @route   POST /api/posts
// @access  Private
export const createPost = async (req, res, next) => {
    try {
        const { text, image } = req.body;

        const post = await Post.create({
            user: req.user._id,
            text,
            image: image || ''
        });

        const populatedPost = await post.populate('user', 'username avatar');

        res.status(201).json(populatedPost);
    } catch (error) {
        next(error);
    }
};

// @desc    Get the logged-in user's feed (their own posts + posts from
//          people they follow), newest first
// @route   GET /api/posts/feed
// @access  Private
export const getFeedPosts = async (req, res, next) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);

        const posts = await Post.find()
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('user', 'username avatar')
            .populate('comments.user', 'username avatar');

        res.status(200).json({ page, limit, count: posts.length, posts });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all posts by a specific user
// @route   GET /api/posts/user/:userId
// @access  Private
export const getUserPosts = async (req, res, next) => {
    try {
        const userExists = await User.exists({ _id: req.params.userId });
        if (!userExists) {
            res.status(404);
            throw new Error('User not found');
        }

        const posts = await Post.find({ user: req.params.userId })
            .sort({ createdAt: -1 })
            .populate('user', 'username avatar')
            .populate('comments.user', 'username avatar');

        res.status(200).json(posts);
    } catch (error) {
        next(error);
    }
};

// @desc    Get a single post by id
// @route   GET /api/posts/:id
// @access  Private
export const getPostById = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.id)
            .populate('user', 'username avatar')
            .populate('comments.user', 'username avatar');

        if (!post) {
            res.status(404);
            throw new Error('Post not found');
        }

        res.status(200).json(post);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete a post (owner or admin only)
// @route   DELETE /api/posts/:id
// @access  Private
export const deletePost = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            res.status(404);
            throw new Error('Post not found');
        }

        const isOwner = post.user.toString() === req.user._id.toString();
        if (!isOwner && !req.user.isAdmin) {
            res.status(403);
            throw new Error('Not authorized to delete this post');
        }

        await post.deleteOne();

        res.status(200).json({ message: 'Post deleted' });
    } catch (error) {
        next(error);
    }
};

// @desc    Like or unlike a post (toggle)
// @route   PUT /api/posts/:id/like
// @access  Private
export const toggleLikePost = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            res.status(404);
            throw new Error('Post not found');
        }

        const alreadyLiked = post.likes.some(
            (id) => id.toString() === req.user._id.toString()
        );

        if (alreadyLiked) {
            post.likes.pull(req.user._id);
        } else {
            post.likes.push(req.user._id);
        }

        await post.save();

        res.status(200).json({ likesCount: post.likes.length, liked: !alreadyLiked });
    } catch (error) {
        next(error);
    }
};

// @desc    Add a comment to a post
// @route   POST /api/posts/:id/comments
// @access  Private
export const addComment = async (req, res, next) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            res.status(404);
            throw new Error('Post not found');
        }

        post.comments.push({ user: req.user._id, text: req.body.text });
        await post.save();

        const updatedPost = await post.populate('comments.user', 'username avatar');

        res.status(201).json(updatedPost.comments[updatedPost.comments.length - 1]);
    } catch (error) {
        next(error);
    }
};
