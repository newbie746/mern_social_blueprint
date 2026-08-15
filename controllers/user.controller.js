import User from '../models/user.model.js';

// @desc    List / search users by username (excludes the logged-in user)
// @route   GET /api/users?search=someName
// @access  Private
export const getUsers = async (req, res, next) => {
    try {
        const { search } = req.query;

        const filter = { _id: { $ne: req.user._id } };
        if (search) {
            filter.username = { $regex: search, $options: 'i' };
        }

        const users = await User.find(filter)
            .select('username avatar bio followers following')
            .limit(20);

        res.status(200).json(users);
    } catch (error) {
        next(error);
    }
};

// @desc    Get a user's public profile by id
// @route   GET /api/users/:id
// @access  Private
export const getUserById = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).select('-password -email');

        if (!user) {
            res.status(404);
            throw new Error('User not found');
        }

        res.status(200).json(user);
    } catch (error) {
        next(error);
    }
};

// @desc    Follow a user
// @route   PUT /api/users/follow/:id
// @access  Private
export const followUser = async (req, res, next) => {
    try {
        const targetId = req.params.id;

        if (targetId === req.user._id.toString()) {
            res.status(400);
            throw new Error('You cannot follow yourself');
        }

        const targetUser = await User.findById(targetId);
        if (!targetUser) {
            res.status(404);
            throw new Error('User not found');
        }

        const alreadyFollowing = targetUser.followers.some(
            (id) => id.toString() === req.user._id.toString()
        );

        if (alreadyFollowing) {
            res.status(400);
            throw new Error('You already follow this user');
        }

        await User.findByIdAndUpdate(targetId, { $addToSet: { followers: req.user._id } });
        await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: targetId } });

        res.status(200).json({ message: `You are now following ${targetUser.username}` });
    } catch (error) {
        next(error);
    }
};

// @desc    Unfollow a user
// @route   PUT /api/users/unfollow/:id
// @access  Private
export const unfollowUser = async (req, res, next) => {
    try {
        const targetId = req.params.id;

        const targetUser = await User.findById(targetId);
        if (!targetUser) {
            res.status(404);
            throw new Error('User not found');
        }

        await User.findByIdAndUpdate(targetId, { $pull: { followers: req.user._id } });
        await User.findByIdAndUpdate(req.user._id, { $pull: { following: targetId } });

        res.status(200).json({ message: `You unfollowed ${targetUser.username}` });
    } catch (error) {
        next(error);
    }
};

// @desc    Get a user's followers
// @route   GET /api/users/:id/followers
// @access  Private
export const getFollowers = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).populate(
            'followers',
            'username avatar bio'
        );

        if (!user) {
            res.status(404);
            throw new Error('User not found');
        }

        res.status(200).json(user.followers);
    } catch (error) {
        next(error);
    }
};

// @desc    Get who a user is following
// @route   GET /api/users/:id/following
// @access  Private
export const getFollowing = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).populate(
            'following',
            'username avatar bio'
        );

        if (!user) {
            res.status(404);
            throw new Error('User not found');
        }

        res.status(200).json(user.following);
    } catch (error) {
        next(error);
    }
};
