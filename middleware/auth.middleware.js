import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

export const protect = async (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token) {
        res.status(401);
        return next(new Error('Not authorized, no token'));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');

        if (!user) {
            res.status(401);
            return next(new Error('Not authorized, user no longer exists'));
        }

        req.user = user;
        next();
    } catch (error) {
        res.status(401);
        next(new Error('Not authorized, token failed'));
    }
};

export const admin = (req, res, next) => {
    if (req.user && req.user.isAdmin) {
        next();
    } else {
        res.status(403);
        next(new Error('Not authorized as an admin'));
    }
};