require('dotenv').config();
const mongoose = require("mongoose");
const Student = require("./models/Student.js");
const Book = require("./models/Book.js");
const Loan = require("./models/Loan.js");

const MONGO_URL = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/collegeManagement";

// Sample Students Data
const studentsData = [
    {
        firstName: "Admin",
        lastName: "Librarian",
        email: "admin@college.edu",
        password: "admin123",
        phone: "9999999999",
        dateOfBirth: new Date("1990-01-01"),
        gender: "Male",
        rollNumber: "ADMIN001",
        department: "Library",
        course: "Administration",
        semester: 1,
        yearOfAdmission: 2020,
        address: "Library Office",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        guardianName: "N/A",
        guardianPhone: "9999999999",
        role: "admin"  // Add this line
    },
    {
        firstName: "Rahul",
        lastName: "Sharma",
        email: "rahul.sharma@college.edu",
        password: "password123",
        phone: "9876543210",
        dateOfBirth: new Date("2002-05-15"),
        gender: "Male",
        rollNumber: "CS2024001",
        department: "Computer Science",
        course: "B.Tech",
        semester: 6,
        yearOfAdmission: 2020,
        address: "123 MG Road",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        guardianName: "Mr. Vijay Sharma",
        guardianPhone: "9876543211"
    },
    {
        firstName: "Priya",
        lastName: "Patel",
        email: "priya.patel@college.edu",
        password: "password123",
        phone: "9876543212",
        dateOfBirth: new Date("2003-08-22"),
        gender: "Female",
        rollNumber: "CS2024002",
        department: "Computer Science",
        course: "B.Tech",
        semester: 4,
        yearOfAdmission: 2022,
        address: "456 Park Street",
        city: "Delhi",
        state: "Delhi",
        pincode: "110001",
        guardianName: "Mr. Ramesh Patel",
        guardianPhone: "9876543213"
    },
    {
        firstName: "Amit",
        lastName: "Kumar",
        email: "amit.kumar@college.edu",
        password: "password123",
        phone: "9876543214",
        dateOfBirth: new Date("2001-12-10"),
        gender: "Male",
        rollNumber: "ME2024001",
        department: "Mechanical",
        course: "B.Tech",
        semester: 8,
        yearOfAdmission: 2020,
        address: "789 Brigade Road",
        city: "Bangalore",
        state: "Karnataka",
        pincode: "560001",
        guardianName: "Mrs. Sunita Kumar",
        guardianPhone: "9876543215"
    },
    {
        firstName: "Sneha",
        lastName: "Reddy",
        email: "sneha.reddy@college.edu",
        password: "password123",
        phone: "9876543216",
        dateOfBirth: new Date("2003-03-18"),
        gender: "Female",
        rollNumber: "EC2024001",
        department: "Electronics",
        course: "B.Tech",
        semester: 4,
        yearOfAdmission: 2022,
        address: "321 Anna Salai",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600001",
        guardianName: "Mr. Ravi Reddy",
        guardianPhone: "9876543217"
    },
    {
        firstName: "Vikram",
        lastName: "Singh",
        email: "vikram.singh@college.edu",
        password: "password123",
        phone: "9876543218",
        dateOfBirth: new Date("2002-07-25"),
        gender: "Male",
        rollNumber: "EE2024001",
        department: "Electrical",
        course: "B.Tech",
        semester: 6,
        yearOfAdmission: 2021,
        address: "654 Mall Road",
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
        guardianName: "Mr. Harpreet Singh",
        guardianPhone: "9876543219"
    }
];

// Books data (same as before)
const booksData = [
    {
        isbn: "978-0132350884",
        title: "Clean Code: A Handbook of Agile Software Craftsmanship",
        author: "Robert C. Martin",
        category: "Technology",
        publisher: "Prentice Hall",
        publishedYear: 2008,
        totalCopies: 5,
        availableCopies: 5,
        location: "A-01",
        description: "A comprehensive guide to writing clean, maintainable code."
    },
    {
        isbn: "978-0201633610",
        title: "Design Patterns: Elements of Reusable Object-Oriented Software",
        author: "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
        category: "Technology",
        publisher: "Addison-Wesley",
        publishedYear: 1994,
        totalCopies: 3,
        availableCopies: 3,
        location: "A-02",
        description: "Classic book on software design patterns."
    },
    {
        isbn: "978-0596517748",
        title: "JavaScript: The Good Parts",
        author: "Douglas Crockford",
        category: "Technology",
        publisher: "O'Reilly Media",
        publishedYear: 2008,
        totalCopies: 4,
        availableCopies: 4,
        location: "A-03",
        description: "Essential guide to JavaScript programming."
    },
    {
        isbn: "978-0134685991",
        title: "Effective Java",
        author: "Joshua Bloch",
        category: "Technology",
        publisher: "Addison-Wesley",
        publishedYear: 2018,
        totalCopies: 3,
        availableCopies: 3,
        location: "A-04",
        description: "Best practices for Java programming."
    },
    {
        isbn: "978-1449355739",
        title: "Learning Python",
        author: "Mark Lutz",
        category: "Technology",
        publisher: "O'Reilly Media",
        publishedYear: 2013,
        totalCopies: 6,
        availableCopies: 6,
        location: "A-05",
        description: "Comprehensive introduction to Python programming."
    },
    {
        isbn: "978-0262033848",
        title: "Introduction to Algorithms",
        author: "Thomas H. Cormen",
        category: "Mathematics",
        publisher: "MIT Press",
        publishedYear: 2009,
        totalCopies: 4,
        availableCopies: 4,
        location: "B-01",
        description: "Comprehensive textbook on algorithms."
    },
    {
        isbn: "978-0136083238",
        title: "Introduction to Mechanical Engineering",
        author: "Jonathan Wickert",
        category: "Engineering",
        publisher: "Cengage Learning",
        publishedYear: 2012,
        totalCopies: 5,
        availableCopies: 5,
        location: "C-01",
        description: "Fundamentals of mechanical engineering."
    },
    {
        isbn: "978-0073383118",
        title: "Database System Concepts",
        author: "Abraham Silberschatz",
        category: "Technology",
        publisher: "McGraw-Hill",
        publishedYear: 2010,
        totalCopies: 4,
        availableCopies: 4,
        location: "A-06",
        description: "Comprehensive database systems textbook."
    },
    {
        isbn: "978-1593279509",
        title: "Eloquent JavaScript",
        author: "Marijn Haverbeke",
        category: "Technology",
        publisher: "No Starch Press",
        publishedYear: 2018,
        totalCopies: 3,
        availableCopies: 3,
        location: "A-07",
        description: "Modern introduction to JavaScript programming."
    },
    {
        isbn: "978-0321751041",
        title: "The Pragmatic Programmer",
        author: "Andrew Hunt, David Thomas",
        category: "Technology",
        publisher: "Addison-Wesley",
        publishedYear: 2019,
        totalCopies: 5,
        availableCopies: 5,
        location: "A-08",
        description: "Essential guide for software developers."
    },
    {
        isbn: "978-0262046305",
        title: "Artificial Intelligence: A Modern Approach",
        author: "Stuart Russell, Peter Norvig",
        category: "Science",
        publisher: "Pearson",
        publishedYear: 2020,
        totalCopies: 4,
        availableCopies: 4,
        location: "B-02",
        description: "Comprehensive AI textbook."
    },
    {
        isbn: "978-0134757599",
        title: "Computer Networking: A Top-Down Approach",
        author: "James Kurose, Keith Ross",
        category: "Technology",
        publisher: "Pearson",
        publishedYear: 2016,
        totalCopies: 5,
        availableCopies: 5,
        location: "A-09",
        description: "Modern approach to computer networking."
    },
    {
        isbn: "978-0062315007",
        title: "The Alchemist",
        author: "Paulo Coelho",
        category: "Fiction",
        publisher: "HarperOne",
        publishedYear: 2014,
        totalCopies: 10,
        availableCopies: 10,
        location: "D-01",
        description: "Inspirational fiction about following dreams."
    },
    {
        isbn: "978-0061120084",
        title: "To Kill a Mockingbird",
        author: "Harper Lee",
        category: "Literature",
        publisher: "Harper Perennial",
        publishedYear: 2006,
        totalCopies: 8,
        availableCopies: 8,
        location: "D-02",
        description: "Classic American literature."
    },
    {
        isbn: "978-0547928227",
        title: "The Hobbit",
        author: "J.R.R. Tolkien",
        category: "Fiction",
        publisher: "Mariner Books",
        publishedYear: 2012,
        totalCopies: 6,
        availableCopies: 6,
        location: "D-03",
        description: "Fantasy adventure classic."
    }
];

async function seedDatabase() {
    try {
        // Connect to MongoDB
        await mongoose.connect(MONGO_URL);
        console.log("✅ Connected to MongoDB");

        // Clear existing data
        console.log("🗑️  Clearing existing data...");
        await Student.deleteMany({});
        await Book.deleteMany({});
        await Loan.deleteMany({});
        console.log("✅ Existing data cleared");

        // Insert Students ONE BY ONE to trigger password hashing
        console.log("👥 Creating students (with password hashing)...");
        const students = [];
        
        for (const studentData of studentsData) {
            const student = new Student(studentData);
            await student.save(); // This triggers the pre('save') hook to hash password
            students.push(student);
            console.log(`   ✅ Created: ${student.email}`);
        }
        
        console.log(`✅ Created ${students.length} students with hashed passwords`);

        // Insert Books
        console.log("📚 Creating books...");
        const books = await Book.insertMany(booksData);
        console.log(`✅ Created ${books.length} books`);

        // Create some sample loans
        console.log("📖 Creating sample loans...");
        const loans = [];

        // Active loan
        loans.push({
            student: students[0]._id,
            book: books[0]._id,
            borrowDate: new Date(),
            dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            status: 'borrowed'
        });

        // Overdue loan
        loans.push({
            student: students[1]._id,
            book: books[1]._id,
            borrowDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
            dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            status: 'borrowed'
        });

        // Returned loan
        loans.push({
            student: students[2]._id,
            book: books[2]._id,
            borrowDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            dueDate: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000),
            returnDate: new Date(Date.now() - 17 * 24 * 60 * 60 * 1000),
            status: 'returned',
            fine: 0
        });

        // Returned late with fine
        loans.push({
            student: students[3]._id,
            book: books[3]._id,
            borrowDate: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
            dueDate: new Date(Date.now() - 26 * 24 * 60 * 60 * 1000),
            returnDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
            status: 'overdue',
            fine: 30
        });

        // Another active loan
        loans.push({
            student: students[4]._id,
            book: books[4]._id,
            borrowDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            status: 'borrowed'
        });

        await Loan.insertMany(loans);
        console.log(`✅ Created ${loans.length} sample loans`);

        // Update book availability
        await Book.findByIdAndUpdate(books[0]._id, { $inc: { availableCopies: -1 } });
        await Book.findByIdAndUpdate(books[1]._id, { $inc: { availableCopies: -1 } });
        await Book.findByIdAndUpdate(books[4]._id, { $inc: { availableCopies: -1 } });
        console.log("✅ Updated book availability");

        // Print summary
        console.log("\n" + "=".repeat(50));
        console.log("🎉 DATABASE SEEDED SUCCESSFULLY!");
        console.log("=".repeat(50));
        console.log("\n📊 Summary:");
        console.log(`   👥 Students: ${students.length}`);
        console.log(`   📚 Books: ${books.length}`);
        console.log(`   📖 Loans: ${loans.length}`);
        console.log("\n🔐 Login Credentials (Password: password123):");
        students.forEach((student, i) => {
            console.log(`   ${i + 1}. ${student.email} (${student.rollNumber})`);
        });
        console.log("\n✅ You can now start the server: node app.js");
        console.log("=".repeat(50) + "\n");

        process.exit(0);
    } catch (err) {
        console.error("❌ Error seeding database:", err);
        process.exit(1);
    }
}

// Run the seed script
seedDatabase();