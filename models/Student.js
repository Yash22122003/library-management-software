const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const studentSchema = new mongoose.Schema({
  // Personal Information
  firstName: {
    type: String,
    required: [true, "First name is required"],
    trim: true,
  },
  lastName: {
    type: String,
    required: [true, "Last name is required"],
    trim: true,
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    // Remove minlength validation here - it will be checked before hashing
  },
  phone: {
    type: String,
    required: [true, "Phone number is required"],
    match: [/^[0-9]{10}$/, "Please enter a valid 10-digit phone number"],
  },
  dateOfBirth: {
    type: Date,
    required: [true, "Date of birth is required"],
  },
  gender: {
    type: String,
    enum: {
      values: ["Male", "Female", "Other"],
      message: "Gender must be Male, Female, or Other",
    },
    required: [true, "Gender is required"],
  },
  role: {
    type: String,
    enum: ["student", "admin"],
    default: "student",
  },

  // Academic Information
  rollNumber: {
    type: String,
    required: [true, "Roll number is required"],
    unique: true,
    trim: true,
  },
  department: {
    type: String,
    required: [true, "Department is required"],
  },
  course: {
    type: String,
    required: [true, "Course is required"],
  },
  semester: {
    type: Number,
    required: [true, "Semester is required"],
    min: [1, "Semester must be at least 1"],
    max: [12, "Semester cannot exceed 12"],
  },
  yearOfAdmission: {
    type: Number,
    required: [true, "Year of admission is required"],
    min: [2000, "Year of admission must be 2000 or later"],
    max: [
      new Date().getFullYear(),
      "Year of admission cannot be in the future",
    ],
  },

  // Address Information
  address: {
    type: String,
    required: [true, "Address is required"],
  },
  city: {
    type: String,
    required: [true, "City is required"],
  },
  state: {
    type: String,
    required: [true, "State is required"],
  },
  pincode: {
    type: String,
    required: [true, "Pincode is required"],
    match: [/^[0-9]{6}$/, "Please enter a valid 6-digit pincode"],
  },

  // Guardian Information
  guardianName: {
    type: String,
    required: [true, "Guardian name is required"],
  },
  guardianPhone: {
    type: String,
    required: [true, "Guardian phone is required"],
    match: [/^[0-9]{10}$/, "Please enter a valid 10-digit phone number"],
  },

  // OTP for login
  otp: {
    type: String,
  },
  otpExpiry: {
    type: Date,
  },

  registrationDate: {
    type: Date,
    default: Date.now,
  },

  isVerified: {
    type: Boolean,
    default: false,
  },

  // Payment History
  payments: [{
    loanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Loan'
    },
    amount: {
      type: Number,
      required: true
    },
    paymentDate: {
      type: Date,
      default: Date.now
    },
    transactionId: String,
    paymentMethod: {
      type: String,
      enum: ['UPI', 'Cash', 'Card'],
      default: 'UPI'
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending'
    },
    remarks: String
  }]
});

// Validate password length BEFORE hashing
studentSchema.pre("validate", function (next) {
  if (this.isModified("password") && this.password) {
    if (this.password.length < 6) {
      this.invalidate(
        "password",
        "Password must be at least 6 characters long"
      );
    }
    if (this.password.length > 128) {
      this.invalidate("password", "Password cannot exceed 128 characters");
    }
  }
  next();
});

// Hash password before saving
studentSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    this.password = await bcrypt.hash(this.password, 10);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
studentSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;
