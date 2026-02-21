require("dotenv").config();
const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const { generatePaymentQR, generatePaymentLink } = require('./utils/paymentService.js');

// Models
const Student = require("./models/Student.js");
const Book = require("./models/Book.js");
const Loan = require("./models/Loan.js");
const Reservation = require("./models/Reservation.js");

// Utils
const { generateOTP, sendOTP } = require("./utils/otpService.js");

// Configuration
const MONGO_URL =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/collegeManagement";
const PORT = process.env.PORT || 3000;

const session = require("express-session");

// Add after other middleware
app.use(
  session({
    secret: process.env.SESSION_SECRET || "library-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }, 
  })
);

// Authentication middleware
function isAuthenticated(req, res, next) {
  if (req.session.studentId) {
    return next();
  }
  res.redirect("/login");
}

function isAdmin(req, res, next) {
  if (req.session.studentId && req.session.role === "admin") {
    return next();
  }
  res.render("error", { error: "Access denied. Admin only." });
}

function isStudent(req, res, next) {
  if (req.session.studentId && req.session.role !== "admin") {
    return next();
  }
  res.render("error", { error: "Access denied. Student account required." });
}

// Database Connection
async function main() {
  await mongoose.connect(MONGO_URL);
}

main()
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// Middleware
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(methodOverride("_method"));

// ============================================================
// AUTHENTICATION ROUTES
// ============================================================

// Registration Page
app.get("/", (req, res) => {
  res.render("register");
});

// Register New Student
app.post("/register", async (req, res) => {
  try {
    const { password, confirmPassword, ...studentData } = req.body;

    // Client-side validation
    if (!password || !confirmPassword) {
      return res.render("error", { error: "Password fields are required" });
    }

    if (password.length < 6) {
      return res.render("error", {
        error: "Password must be at least 6 characters long",
      });
    }

    if (password.length > 128) {
      return res.render("error", {
        error: "Password is too long (max 128 characters)",
      });
    }

    // Validate password match
    if (password !== confirmPassword) {
      return res.render("error", { error: "Passwords do not match" });
    }

    // Check for duplicate email or roll number
    const existing = await Student.findOne({
      $or: [
        { email: studentData.email },
        { rollNumber: studentData.rollNumber },
      ],
    });

    if (existing) {
      return res.render("error", {
        error: "Email or Roll Number already registered",
      });
    }

    // Create new student
    const newStudent = new Student({
      ...studentData,
      password,
    });

    await newStudent.save();

    console.log("✅ Student registered:", newStudent.email);
    res.render("success", { student: newStudent });
  } catch (err) {
    console.error("❌ Registration error:", err);

    // Handle validation errors
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.render("error", { error: messages.join(", ") });
    }

    // Handle duplicate key errors
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return res.render("error", { error: `${field} already exists` });
    }

    res.render("error", { error: err.message });
  }
});

// Login Page
app.get("/login", (req, res) => {
  res.render("login");
});

// Password Login
app.post("/login", async (req, res) => {
  try {
      const { identifier, password } = req.body;
      
      const student = await Student.findOne({
          $or: [{ email: identifier }, { rollNumber: identifier }]
      });
      
      if (!student) {
          return res.render("error", { error: "Student not found. Please register first." });
      }
      
      const isMatch = await student.comparePassword(password);
      
      if (!isMatch) {
          return res.render("error", { error: "Invalid password" });
      }
      
      // Store session
      req.session.studentId = student._id;
      req.session.role = student.role;
      req.session.name = `${student.firstName} ${student.lastName}`;
      
      // Redirect based on role
      if (student.role === 'admin') {
          res.redirect("/admin/dashboard");
      } else {
          res.redirect("/student/dashboard");
      }
      
  } catch (err) {
      console.error("❌ Login error:", err);
      res.render("error", { error: "Login failed: " + err.message });
  }
});
// OTP Login Page
app.get("/login/otp", (req, res) => {
  res.render("otpLogin");
});

// Send OTP
app.post("/login/otp/send", async (req, res) => {
  try {
    const { identifier } = req.body;

    console.log("📧 OTP request for:", identifier);

    const student = await Student.findOne({
      $or: [{ email: identifier }, { rollNumber: identifier }],
    });

    if (!student) {
      console.log("❌ Student not found");
      return res.render("error", { error: "Student not found" });
    }

    console.log("✅ Student found:", student.email);

    // Generate and save OTP
    const otp = generateOTP();
    student.otp = otp;
    student.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await student.save();

    console.log("🔢 Generated OTP:", otp);
    console.log("📤 Sending to:", student.email);

    // Send OTP via email
    const emailSent = await sendOTP(student.email, otp, student.firstName);

    if (!emailSent) {
      console.error("❌ Email failed");
      return res.render("error", {
        error: `Email delivery failed. TEST OTP: ${otp}. Check SendGrid configuration.`,
      });
    }

    console.log("✅ Email sent successfully");
    res.render("verifyOtp", { email: student.email });
  } catch (err) {
    console.error("❌ OTP send error:", err);
    res.render("error", { error: err.message });
  }
});

// Verify OTP
app.post("/login/otp/verify", async (req, res) => {
  try {
      const { email, otp } = req.body;
      const student = await Student.findOne({ email });
      
      if (!student) {
          return res.render("error", { error: "Student not found" });
      }
      
      if (student.otp !== otp) {
          return res.render("error", { error: "Invalid OTP" });
      }
      
      if (new Date() > student.otpExpiry) {
          return res.render("error", { error: "OTP expired" });
      }
      
      student.otp = undefined;
      student.otpExpiry = undefined;
      student.isVerified = true;
      await student.save();
      
      // Store session
      req.session.studentId = student._id;
      req.session.role = student.role;
      req.session.name = `${student.firstName} ${student.lastName}`;
      
      // Redirect based on role
      if (student.role === 'admin') {
          res.redirect("/admin/dashboard");
      } else {
          res.redirect("/student/dashboard");
      }
  } catch (err) {
      res.render("error", { error: err.message });
  }
});
// Logout route
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login");
});

// ============================================================
// DASHBOARD ROUTES
// ============================================================

app.get("/admin/dashboard", isAuthenticated, isAdmin, async (req, res) => {
  try {
    console.log("📊 Loading dashboard...");

    // Get statistics
    const totalStudents = await Student.countDocuments();
    const totalBooks = await Book.countDocuments();
    const availableBooks = await Book.countDocuments({
      availableCopies: { $gt: 0 },
    });
    const activeLoans = await Loan.countDocuments({ returnDate: null });
    const overdueLoans = await Loan.countDocuments({
      returnDate: null,
      dueDate: { $lt: new Date() },
    });

    console.log("✅ Stats loaded");

    // Popular books (aggregation)
    let popularBooks = [];
    try {
      popularBooks = await Loan.aggregate([
        { $group: { _id: "$book", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "books",
            localField: "_id",
            foreignField: "_id",
            as: "bookInfo",
          },
        },
        { $unwind: "$bookInfo" },
      ]);
      console.log("✅ Popular books:", popularBooks.length);
    } catch (aggErr) {
      console.log("⚠️ Popular books aggregation failed:", aggErr.message);
    }

    // Recent loans (filtered for valid references)
    let recentLoans = [];
    try {
      const allLoans = await Loan.find()
        .populate("student", "firstName lastName")
        .populate("book", "title")
        .sort({ createdAt: -1 })
        .limit(10);

      // Filter out loans with deleted students/books
      recentLoans = allLoans
        .filter((loan) => loan.student && loan.book)
        .slice(0, 5);

      console.log("✅ Recent loans (valid):", recentLoans.length);
    } catch (loanErr) {
      console.log("⚠️ Recent loans failed:", loanErr.message);
    }

    // Total fines
    let totalFines = 0;
    try {
      const fineStats = await Loan.aggregate([
        { $group: { _id: null, totalFines: { $sum: "$fine" } } },
      ]);
      totalFines = fineStats[0]?.totalFines || 0;
      console.log("✅ Total fines:", totalFines);
    } catch (fineErr) {
      console.log("⚠️ Fines calculation failed:", fineErr.message);
    }

    console.log("🎨 Rendering dashboard...");

    res.render("dashboard", {
      totalStudents,
      totalBooks,
      availableBooks,
      activeLoans,
      overdueLoans,
      popularBooks,
      recentLoans,
      totalFines,
    });

    console.log("✅ Dashboard rendered successfully");
  } catch (err) {
    console.error("❌ Dashboard error:", err);
    res.render("error", { error: "Failed to load dashboard: " + err.message });
  }
});

// Student Dashboard
app.get("/student/dashboard", isAuthenticated, async (req, res) => {
  try {
      const student = await Student.findById(req.session.studentId);
      
      // Get student's loans
      const myLoans = await Loan.find({ student: req.session.studentId })
          .populate('book', 'title author isbn')
          .sort({ borrowDate: -1 });
      
      // Active loans
      const activeLoans = myLoans.filter(loan => !loan.returnDate);
      
      // Overdue loans
      const overdueLoans = activeLoans.filter(loan => new Date() > loan.dueDate);
      
      // Total fines (ADD THIS)
      const totalFines = myLoans.reduce((sum, loan) => sum + (loan.fine || 0), 0);
      
      // Available books count
      const availableBooks = await Book.countDocuments({ availableCopies: { $gt: 0 } });
      
      res.render("studentDashboard", {
          student,
          myLoans,
          activeLoans: activeLoans.length,
          overdueLoans: overdueLoans.length,
          totalFines, // ADD THIS
          availableBooks,
          myFines: totalFines // ADD THIS for button display
      });
  } catch (err) {
      console.error("Student dashboard error:", err);
      res.render("error", { error: err.message });
  }
});

// ============================================================
// STUDENT ROUTES
// ============================================================

// View All Students
app.get("/students", isAuthenticated, isAdmin, async (req, res) => {
  try {
    const students = await Student.find().sort({ registrationDate: -1 });
    res.render("student", { students });
  } catch (err) {
    console.error("Error fetching students:", err);
    res.render("error", { error: err.message });
  }
});

// Delete Student (with validation)
app.delete("/students/:id", async (req, res) => {
  try {
    // Check for active loans
    const activeLoans = await Loan.countDocuments({
      student: req.params.id,
      returnDate: null,
    });

    if (activeLoans > 0) {
      return res.render("error", {
        error:
          "Cannot delete student with active loans. Please return all books first.",
      });
    }

    await Student.findByIdAndDelete(req.params.id);
    res.redirect("/students");
  } catch (err) {
    console.error("Error deleting student:", err);
    res.render("error", { error: err.message });
  }
});

// ============================================================
// BOOK ROUTES
// ============================================================

// View All Books (with pagination)
app.get("/books", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    const totalBooks = await Book.countDocuments();
    const books = await Book.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPages = Math.ceil(totalBooks / limit);

    res.render("books", {
      books,
      currentPage: page,
      totalPages,
    });
  } catch (err) {
    console.error("Error fetching books:", err);
    res.render("error", { error: err.message });
  }
});

// Add Book Page
app.get("/books/new", isAuthenticated, isAdmin, (req, res) => {
  res.render("addBook");
});

// Create Book
app.post("/books", isAuthenticated, isAdmin, async (req, res) => {
  try {
    const bookData = req.body;
    bookData.availableCopies = bookData.totalCopies;

    const newBook = new Book(bookData);
    await newBook.save();
    res.redirect("/books");
  } catch (err) {
    console.error("Error creating book:", err);
    res.render("error", { error: err.message });
  }
});

// View Book Details
app.get("/books/:id", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.render("error", { error: "Book not found" });
    }
    res.render("bookDetails", { book });
  } catch (err) {
    console.error("Error fetching book:", err);
    res.render("error", { error: err.message });
  }
});

// Edit Book Page
app.get("/books/:id/edit", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.render("error", { error: "Book not found" });
    }
    res.render("editBook", { book });
  } catch (err) {
    console.error("Error fetching book:", err);
    res.render("error", { error: err.message });
  }
});

// Update Book
app.put("/books/:id", async (req, res) => {
  try {
    const book = await Book.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!book) {
      return res.render("error", { error: "Book not found" });
    }
    res.redirect(`/books/${book._id}`);
  } catch (err) {
    console.error("Error updating book:", err);
    res.render("error", { error: err.message });
  }
});

// Delete Book (with validation)
app.delete("/books/:id", async (req, res) => {
  try {
    // Check for active loans
    const activeLoans = await Loan.countDocuments({
      book: req.params.id,
      returnDate: null,
    });

    if (activeLoans > 0) {
      return res.render("error", {
        error:
          "Cannot delete book with active loans. Please return all copies first.",
      });
    }

    await Book.findByIdAndDelete(req.params.id);
    res.redirect("/books");
  } catch (err) {
    console.error("Error deleting book:", err);
    res.render("error", { error: err.message });
  }
});

// Search Books
app.get("/books/search/query", async (req, res) => {
  try {
    const { q, category } = req.query;
    let query = {};

    if (q) {
      query.$text = { $search: q };
    }
    if (category && category !== "All") {
      query.category = category;
    }

    const books = await Book.find(query).limit(50);
    res.render("books", {
      books,
      currentPage: 1,
      totalPages: 1,
      searchQuery: q,
      selectedCategory: category,
    });
  } catch (err) {
    console.error("Error searching books:", err);
    res.render("error", { error: err.message });
  }
});

// ============================================================
// LOAN ROUTES
// ============================================================

// Borrow Book Page
app.get("/loans/borrow", isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { bookId } = req.query;
    const book = bookId ? await Book.findById(bookId) : null;
    const students = await Student.find().sort({ firstName: 1 });
    const books = await Book.find({ availableCopies: { $gt: 0 } }).sort({
      title: 1,
    });

    res.render("borrowBook", { students, books, selectedBook: book });
  } catch (err) {
    console.error("Error loading borrow page:", err);
    res.render("error", { error: err.message });
  }
});

// Process Borrow
app.post("/loans/borrow", async (req, res) => {
  try {
    const { studentId, bookId, days } = req.body;

    const student = await Student.findById(studentId);
    const book = await Book.findById(bookId);

    if (!student) {
      return res.render("error", { error: "Student not found" });
    }
    if (!book) {
      return res.render("error", { error: "Book not found" });
    }
    if (book.availableCopies <= 0) {
      return res.render("error", { error: "Book not available" });
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + parseInt(days || 14));

    const loan = new Loan({
      student: studentId,
      book: bookId,
      dueDate,
    });

    await loan.save();

    book.availableCopies -= 1;
    await book.save();

    res.redirect("/loans");
  } catch (err) {
    console.error("Error borrowing book:", err);
    res.render("error", { error: err.message });
  }
});

// View All Loans
app.get("/loans", async (req, res) => {
  try {
    const allLoans = await Loan.find()
      .populate("student", "firstName lastName email rollNumber")
      .populate("book", "title author isbn")
      .sort({ createdAt: -1 });

    // Filter out loans with deleted students or books
    const loans = allLoans.filter((loan) => loan.student && loan.book);

    console.log(
      `✅ Loaded ${loans.length} valid loans (filtered from ${allLoans.length} total)`
    );

    res.render("loans", { loans });
  } catch (err) {
    console.error("Error fetching loans:", err);
    res.render("error", { error: err.message });
  }
});

// Return Book
app.post("/loans/return/:id", async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id).populate("book");

    if (!loan) {
      return res.render("error", { error: "Loan not found" });
    }

    if (loan.returnDate) {
      return res.render("error", { error: "Book already returned" });
    }

    loan.returnDate = new Date();

    // Calculate fine if overdue (₹5 per day)
    if (loan.returnDate > loan.dueDate) {
      const daysLate = Math.ceil(
        (loan.returnDate - loan.dueDate) / (1000 * 60 * 60 * 24)
      );
      loan.fine = daysLate * 5;
      loan.status = "overdue";
    } else {
      loan.status = "returned";
    }

    await loan.save();

    const book = await Book.findById(loan.book._id);
    book.availableCopies += 1;
    await book.save();

    res.redirect("/loans");
  } catch (err) {
    console.error("Error returning book:", err);
    res.render("error", { error: err.message });
  }
});

// View Overdue Loans
app.get("/loans/overdue", async (req, res) => {
  try {
    const today = new Date();
    const allLoans = await Loan.find({
      returnDate: null,
      dueDate: { $lt: today },
    })
      .populate("student", "firstName lastName email phone")
      .populate("book", "title author isbn")
      .sort({ dueDate: 1 });

    // Filter out loans with deleted students or books
    const loans = allLoans.filter((loan) => loan.student && loan.book);

    console.log(`⚠️ Found ${loans.length} overdue loans`);

    res.render("overdue", { loans });
  } catch (err) {
    console.error("Error fetching overdue loans:", err);
    res.render("error", { error: err.message });
  }
});



// ============================================
// PAYMENT ROUTES
// ============================================

// View Pending Fines (Student Dashboard)
app.get("/student/fines", isAuthenticated, isStudent, async (req, res) => {
    try {
        const student = await Student.findById(req.session.studentId)
            .populate('payments.loanId');
        
        // Get all loans with fines
        const loansWithFines = await Loan.find({
            student: req.session.studentId,
            fine: { $gt: 0 }
        }).populate('book', 'title author');
        
        // Calculate total pending fines
        const totalFines = loansWithFines.reduce((sum, loan) => sum + loan.fine, 0);
        
        // Get payment history
        const paymentHistory = student.payments || [];
        
        res.render("studentFines", {
            student,
            loansWithFines,
            totalFines,
            paymentHistory
        });
    } catch (err) {
        console.error("Error loading fines:", err);
        res.render("error", { error: err.message });
    }
});

// Generate Payment QR Code
app.get("/student/pay/:loanId", isAuthenticated, isStudent, async (req, res) => {
    try {
        const loan = await Loan.findById(req.params.loanId)
            .populate('student', 'firstName lastName email rollNumber')
            .populate('book', 'title author');
        
        if (!loan) {
            return res.render("error", { error: "Loan not found" });
        }
        
        // Check if student owns this loan
        if (loan.student._id.toString() !== req.session.studentId) {
            return res.render("error", { error: "Unauthorized access" });
        }
        
        if (loan.fine <= 0) {
            return res.render("error", { error: "No fine to pay" });
        }
        
        // Generate payment description
        const transactionNote = `Fine for ${loan.book.title} - ${loan.student.rollNumber}`;
        
        // Generate QR Code
        const qrCode = await generatePaymentQR(
            loan.fine,
            `${loan.student.firstName} ${loan.student.lastName}`,
            transactionNote
        );
        
        // Generate payment link (for mobile)
        const paymentLink = generatePaymentLink(
            loan.fine,
            `${loan.student.firstName} ${loan.student.lastName}`,
            transactionNote
        );
        
        res.render("paymentQR", {
            loan,
            qrCode,
            paymentLink,
            student: loan.student
        });
        
    } catch (err) {
        console.error("Error generating payment QR:", err);
        res.render("error", { error: err.message });
    }
});

// Mark Payment as Complete (Manual Verification by Admin)
app.post("/admin/verify-payment/:loanId", isAuthenticated, isAdmin, async (req, res) => {
    try {
        const { transactionId, paymentMethod, remarks } = req.body;
        
        const loan = await Loan.findById(req.params.loanId)
            .populate('student');
        
        if (!loan) {
            return res.render("error", { error: "Loan not found" });
        }
        
        // Record payment
        const student = await Student.findById(loan.student._id);
        student.payments.push({
            loanId: loan._id,
            amount: loan.fine,
            paymentDate: new Date(),
            transactionId,
            paymentMethod,
            status: 'completed',
            remarks
        });
        await student.save();
        
        // Clear fine from loan
        loan.fine = 0;
        loan.status = 'returned';
        await loan.save();
        
        res.redirect("/loans");
    } catch (err) {
        console.error("Error verifying payment:", err);
        res.render("error", { error: err.message });
    }
});

// Student: Submit Payment Proof
app.post("/student/payment-proof/:loanId", isAuthenticated, isStudent, async (req, res) => {
    try {
        const { transactionId, remarks } = req.body;
        
        const loan = await Loan.findById(req.params.loanId);
        
        if (!loan || loan.student.toString() !== req.session.studentId) {
            return res.render("error", { error: "Invalid loan" });
        }
        
        // Record pending payment
        const student = await Student.findById(req.session.studentId);
        student.payments.push({
            loanId: loan._id,
            amount: loan.fine,
            transactionId,
            paymentMethod: 'UPI',
            status: 'pending',
            remarks
        });
        await student.save();
        
        res.render("success", {
            student: {
                firstName: student.firstName,
                lastName: student.lastName,
                message: "Payment submitted for verification. Admin will verify and update your fine status."
            }
        });
        
    } catch (err) {
        console.error("Error submitting payment:", err);
        res.render("error", { error: err.message });
    }
});

// ============================================================
// ADMIN/UTILITY ROUTES
// ============================================================

// Cleanup Orphaned Loans
app.get("/admin/cleanup", async (req, res) => {
  try {
    const allLoans = await Loan.find().populate("student").populate("book");

    let cleaned = 0;
    for (const loan of allLoans) {
      if (!loan.student || !loan.book) {
        await Loan.findByIdAndDelete(loan._id);
        cleaned++;
      }
    }

    res.send(`
            <h1>✅ Cleanup Complete</h1>
            <p>Removed ${cleaned} orphaned loan(s).</p>
            <a href="/dashboard">Back to Dashboard</a>
        `);
  } catch (err) {
    console.error("Cleanup error:", err);
    res.send("Error: " + err.message);
  }
});

// ============================================================
// START SERVER
// ============================================================

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📚 Library Management System`);
});
