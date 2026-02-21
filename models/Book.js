const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema({
    isbn: { 
        type: String, 
        required: true, 
        unique: true,
        trim: true 
    },
    title: { 
        type: String, 
        required: true,
        index: true 
    },
    author: { 
        type: String, 
        required: true,
        index: true 
    },
    category: { 
        type: String, 
        required: true,
        enum: ['Fiction', 'Non-Fiction', 'Science', 'Technology', 'History', 'Mathematics', 'Engineering', 'Literature', 'Other']
    },
    publisher: { 
        type: String 
    },
    publishedYear: { 
        type: Number,
        min: 1900,
        max: new Date().getFullYear()
    },
    totalCopies: { 
        type: Number, 
        required: true, 
        min: 1,
        default: 1 
    },
    availableCopies: { 
        type: Number, 
        required: true,
        min: 0
    },
    location: { 
        type: String,
        default: 'A-01' 
    },
    description: {
        type: String
    }
}, { timestamps: true });

// Text search index for title and author
bookSchema.index({ title: 'text', author: 'text' });

// Validate availableCopies <= totalCopies
bookSchema.pre('save', function(next) {
    if (this.availableCopies > this.totalCopies) {
        next(new Error('Available copies cannot exceed total copies'));
    }
    next();
});

module.exports = mongoose.model("Book", bookSchema);