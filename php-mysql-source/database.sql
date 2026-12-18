-- ============================================================================
-- Student Feedback Form for Placement Training - MySQL Database Creation Script
-- Compatible with MySQL 8.0+ / MariaDB 10.5+
-- ============================================================================

CREATE DATABASE IF NOT EXISTS placement_feedback_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE placement_feedback_db;

-- 1. Students Table
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  department VARCHAR(120) NOT NULL,
  year_of_study ENUM('Second Year', 'Third Year', 'Final Year') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Admins Table
CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(80) NOT NULL DEFAULT 'Placement Officer',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Placement Feedback Table (UNIQUE constraint on student_email prevents duplicates)
CREATE TABLE IF NOT EXISTS feedback (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id INT UNSIGNED NULL,
  student_name VARCHAR(120) NOT NULL,
  year_of_study ENUM('Second Year', 'Third Year', 'Final Year') NOT NULL,
  department VARCHAR(120) NOT NULL,
  student_email VARCHAR(160) NOT NULL UNIQUE,
  q1_useful ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  q2_trainer ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  q3_aptitude ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  q4_communication ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  q5_technical ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  q6_mock_interviews ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  q7_doubts ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  q8_schedule ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  q9_overall ENUM('Very Good', 'Good', 'Average', 'Bad') NOT NULL,
  suggestions TEXT NULL,
  average_score DECIMAL(3,2) NOT NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_feedback_student
    FOREIGN KEY (student_id) REFERENCES students(id)
    ON DELETE SET NULL,
  INDEX idx_feedback_dept_year (department, year_of_study),
  INDEX idx_feedback_submitted_at (submitted_at)
) ENGINE=InnoDB;

-- Seed Demo Student Accounts (password: Student@123)
INSERT INTO students (full_name, email, password_hash, department, year_of_study)
VALUES
  ('Rohan Verma', 'rohan.verma@college.edu', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Computer Science & Engineering', 'Final Year'),
  ('Priya Nair', 'priya.nair@college.edu', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Information Technology', 'Third Year')
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

-- Seed Demo Admin Account (password: Admin@123)
INSERT INTO admins (full_name, email, password_hash, role)
VALUES
  ('Dr. Kavita Iyer', 'admin@college.edu', '$2y$10$TKh8H1.PfQx37YgCzwiKb.KjNyWgaHb9cbcoQgdIVFlYg7B77UdFm', 'Placement Officer')
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);
