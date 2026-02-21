# 📚 Library Management System

A full-stack web application for managing library operations with role-based authentication, book tracking, and automated fine calculation.

![Dashboard Screenshot](screenshots/dashboard.png)

## 🎯 Features

### For Students:
- 🔐 Secure login with password or OTP
- 📖 Browse and search book catalog
- 📋 View personal loan history
- 💰 Track fines and due dates

### For Librarians:
- 👥 Manage student accounts
- 📚 Add/Edit/Delete books
- 🔄 Issue and return books
- ⚠️ Monitor overdue loans
- 📊 View analytics dashboard

## 🛠️ Tech Stack

**Backend:**
- Node.js & Express.js
- MongoDB with Mongoose ODM
- bcrypt for password hashing
- SendGrid for email notifications

**Frontend:**
- EJS templating engine
- Custom CSS with responsive design
- Vanilla JavaScript

**Tools:**
- method-override for RESTful routing
- dotenv for environment variables

## 📦 Installation

```bash
# Clone repository
git clone https://github.com/yourusername/library-management.git
cd library-management

# Install dependencies
npm install

# Create .env file
SENDGRID_API_KEY=your-api-key
MONGODB_URI=mongodb://127.0.0.1:27017/collegeManagement
PORT=3000

# Seed database with sample data
node seed.js

# Start server
node app.js