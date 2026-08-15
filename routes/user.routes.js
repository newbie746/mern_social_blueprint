import express from 'express';
import {
    getUsers,
    getUserById,
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All user routes require a logged-in user.
router.use(protect);

router.get('/', getUsers);
router.get('/:id', getUserById);
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);
router.put('/follow/:id', followUser);
router.put('/unfollow/:id', unfollowUser);

export default router;
