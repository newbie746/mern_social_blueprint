import { validationResult } from 'express-validator';

// Run after an express-validator check chain. Collects any failures and
// short-circuits with a 400 before the request ever reaches a controller.
export const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            message: errors.array()[0].msg,
            errors: errors.array().map((e) => ({ field: e.path, message: e.msg }))
        });
    }

    next();
};
