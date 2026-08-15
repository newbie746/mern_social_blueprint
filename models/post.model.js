import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true, trim: true, maxlength: 300 }
    },
    { timestamps: true }
);

const postSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true, trim: true, maxlength: 500 },
        image: { type: String, default: '' },
        likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        comments: [commentSchema]
    },
    { timestamps: true }
);

// Common list query pattern is "posts by a user, newest first" -- index it.
postSchema.index({ user: 1, createdAt: -1 });

const Post = mongoose.model('Post', postSchema);
export default Post;
