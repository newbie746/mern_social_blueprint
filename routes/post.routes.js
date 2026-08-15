import express from 'express';
import { body } from 'express-validator';
import {
    createPost,
    getFeedPosts,
    getUserPosts,
    getPostById,
    deletePost,
    toggleLikePost,
    addComment
} from '../controllers/post.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const router = express.Router();

const createPostValidation = [
    body('text')
        .trim()
        .notEmpty()
        .withMessage('Post text is required')
        .isLength({ max: 500 })
        .withMessage('Post text must be 500 characters or fewer')
];

const commentValidation = [
    body('text')
        .trim()
        .notEmpty()
        .withMessage('Comment text is required')
        .isLength({ max: 300 })
        .withMessage('Comment must be 300 characters or fewer')
];

// All post routes require a logged-in user.
router.use(protect);

// IMPORTANT: static routes like /feed must be registered before the
// dynamic /:id route, or Express will try to treat "feed" as a post id.
router.get('/feed', getFeedPosts);
router.get('/user/:userId', getUserPosts);

router.post('/', createPostValidation, validate, createPost);
router.get('/:id', getPostById);
router.delete('/:id', deletePost);
router.put('/:id/like', toggleLikePost);
router.post('/:id/comments', commentValidation, validate, addComment);

export default router;
