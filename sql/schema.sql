-- CareerHub Production MySQL Schema (SaaS Multi-Tenant + Video Classes + Live Sessions)
-- Engine: InnoDB, Charset: utf8mb4

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'institution', 'admin') NOT NULL DEFAULT 'student',
  institution_id BIGINT UNSIGNED NULL,
  status ENUM('active', 'blocked') NOT NULL DEFAULT 'active',
  avatar_url VARCHAR(500) NULL,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_status (role, status),
  KEY idx_users_institution (institution_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS institutions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(180) NOT NULL,
  slug VARCHAR(200) NOT NULL,
  code VARCHAR(32) NOT NULL,
  owner_user_id BIGINT UNSIGNED NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  city VARCHAR(100) NOT NULL DEFAULT '',
  website VARCHAR(300) NOT NULL DEFAULT '',
  plan ENUM('free', 'pro', 'enterprise') NOT NULL DEFAULT 'free',
  status ENUM('active', 'pending', 'suspended') NOT NULL DEFAULT 'active',
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  max_students INT UNSIGNED NOT NULL DEFAULT 100,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_institutions_slug (slug),
  UNIQUE KEY uq_institutions_code (code),
  KEY idx_institutions_status_plan (status, plan),
  CONSTRAINT fk_institutions_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS courses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  institution_id BIGINT UNSIGNED NULL,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL,
  category VARCHAR(100) NOT NULL,
  instructor VARCHAR(150) NOT NULL DEFAULT 'Career Hub Academy',
  description TEXT NOT NULL,
  lessons INT UNSIGNED NOT NULL DEFAULT 0,
  duration VARCHAR(80) NOT NULL DEFAULT '0 Hours',
  level ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL DEFAULT 'Beginner',
  rating DECIMAL(3, 2) NOT NULL DEFAULT 4.80,
  students_count INT UNSIGNED NOT NULL DEFAULT 0,
  price VARCHAR(50) NOT NULL DEFAULT 'Free',
  original_price VARCHAR(50) NOT NULL DEFAULT '',
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  color VARCHAR(30) NOT NULL DEFAULT 'blue',
  featured TINYINT(1) NOT NULL DEFAULT 0,
  tags JSON NULL,
  status ENUM('published', 'draft', 'archived') NOT NULL DEFAULT 'published',
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_courses_slug (slug),
  KEY idx_courses_category_level (category, level),
  KEY idx_courses_status_featured (status, featured),
  KEY idx_courses_institution (institution_id),
  CONSTRAINT fk_courses_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_courses_institution FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS course_enrollments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NOT NULL,
  progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
  enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_enrollment_user_course (user_id, course_id),
  KEY idx_enrollments_course (course_id),
  CONSTRAINT fk_enrollments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS video_classes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  institution_id BIGINT UNSIGNED NULL,
  course_id BIGINT UNSIGNED NULL,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL,
  subject VARCHAR(120) NOT NULL DEFAULT 'General Studies',
  category VARCHAR(100) NOT NULL DEFAULT 'Government',
  instructor VARCHAR(150) NOT NULL DEFAULT 'Career Hub Faculty',
  description TEXT NOT NULL,
  level ENUM('Beginner', 'Intermediate', 'Advanced') NOT NULL DEFAULT 'Beginner',
  thumbnail_url VARCHAR(500) NOT NULL DEFAULT '',
  duration_label VARCHAR(80) NOT NULL DEFAULT '0 Hours',
  is_free TINYINT(1) NOT NULL DEFAULT 1,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  status ENUM('published', 'draft', 'archived') NOT NULL DEFAULT 'published',
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_video_classes_slug (slug),
  KEY idx_video_classes_cat_status (category, status),
  KEY idx_video_classes_institution (institution_id),
  CONSTRAINT fk_video_classes_institution FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL,
  CONSTRAINT fk_video_classes_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  CONSTRAINT fk_video_classes_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS video_lectures (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  video_class_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  video_url VARCHAR(600) NOT NULL,
  duration_minutes INT UNSIGNED NOT NULL DEFAULT 15,
  is_preview TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lectures_class_order (video_class_id, sort_order),
  CONSTRAINT fk_lectures_video_class FOREIGN KEY (video_class_id) REFERENCES video_classes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS live_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  institution_id BIGINT UNSIGNED NULL,
  video_class_id BIGINT UNSIGNED NULL,
  title VARCHAR(200) NOT NULL,
  subject VARCHAR(120) NOT NULL DEFAULT 'Live Batch',
  category VARCHAR(100) NOT NULL DEFAULT 'Government',
  host_name VARCHAR(150) NOT NULL DEFAULT 'Career Hub Mentor',
  description TEXT NULL,
  scheduled_at DATETIME NOT NULL,
  duration_minutes INT UNSIGNED NOT NULL DEFAULT 60,
  meeting_url VARCHAR(600) NOT NULL DEFAULT '',
  meeting_room_code VARCHAR(80) NOT NULL DEFAULT '',
  status ENUM('scheduled', 'live', 'ended', 'cancelled') NOT NULL DEFAULT 'scheduled',
  max_participants INT UNSIGNED NOT NULL DEFAULT 500,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_live_sessions_status_sched (status, scheduled_at),
  KEY idx_live_sessions_institution (institution_id),
  CONSTRAINT fk_live_sessions_institution FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL,
  CONSTRAINT fk_live_sessions_class FOREIGN KEY (video_class_id) REFERENCES video_classes(id) ON DELETE SET NULL,
  CONSTRAINT fk_live_sessions_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS live_session_registrations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  live_session_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  joined_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_live_reg_session_user (live_session_id, user_id),
  CONSTRAINT fk_live_reg_session FOREIGN KEY (live_session_id) REFERENCES live_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_live_reg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exams (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  short_name VARCHAR(50) NOT NULL,
  slug VARCHAR(170) NOT NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  level VARCHAR(100) NOT NULL DEFAULT 'All Levels',
  subjects VARCHAR(255) NOT NULL DEFAULT '',
  tags JSON NULL,
  icon_key VARCHAR(60) NOT NULL DEFAULT 'GraduationCap',
  color VARCHAR(30) NOT NULL DEFAULT 'blue',
  popular TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('published', 'draft') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_exams_slug (slug),
  KEY idx_exams_category_popular (category, popular),
  KEY idx_exams_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mock_tests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  institution_id BIGINT UNSIGNED NULL,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL,
  exam_id BIGINT UNSIGNED NULL,
  exam_category VARCHAR(100) NOT NULL,
  subject VARCHAR(150) NOT NULL,
  questions_count INT UNSIGNED NOT NULL DEFAULT 0,
  duration_minutes INT UNSIGNED NOT NULL DEFAULT 60,
  total_marks INT UNSIGNED NOT NULL DEFAULT 100,
  difficulty ENUM('Easy', 'Medium', 'Hard') NOT NULL DEFAULT 'Medium',
  attempts_count INT UNSIGNED NOT NULL DEFAULT 0,
  tag VARCHAR(60) NOT NULL DEFAULT '',
  color VARCHAR(30) NOT NULL DEFAULT 'blue',
  is_free TINYINT(1) NOT NULL DEFAULT 1,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  status ENUM('published', 'draft') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_mock_tests_slug (slug),
  KEY idx_mock_tests_category_difficulty (exam_category, difficulty),
  KEY idx_mock_tests_status (status),
  KEY idx_mock_tests_institution (institution_id),
  CONSTRAINT fk_mock_tests_exam FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE SET NULL,
  CONSTRAINT fk_mock_tests_institution FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mock_test_questions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  mock_test_id BIGINT UNSIGNED NOT NULL,
  question_text TEXT NOT NULL,
  options JSON NOT NULL,
  correct_option_index TINYINT UNSIGNED NOT NULL,
  marks DECIMAL(5, 2) NOT NULL DEFAULT 2.00,
  negative_marks DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  explanation TEXT NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_questions_test_order (mock_test_id, sort_order),
  CONSTRAINT fk_questions_mock_test FOREIGN KEY (mock_test_id) REFERENCES mock_tests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mock_test_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  mock_test_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  score DECIMAL(7, 2) NOT NULL DEFAULT 0.00,
  total_marks INT UNSIGNED NOT NULL DEFAULT 100,
  correct_count INT UNSIGNED NOT NULL DEFAULT 0,
  wrong_count INT UNSIGNED NOT NULL DEFAULT 0,
  unanswered_count INT UNSIGNED NOT NULL DEFAULT 0,
  time_taken_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  answers JSON NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attempts_user_test (user_id, mock_test_id),
  KEY idx_attempts_test (mock_test_id),
  CONSTRAINT fk_attempts_mock_test FOREIGN KEY (mock_test_id) REFERENCES mock_tests(id) ON DELETE CASCADE,
  CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS current_affairs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(270) NOT NULL,
  category VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  content LONGTEXT NOT NULL,
  published_date DATE NOT NULL,
  icon_key VARCHAR(60) NOT NULL DEFAULT 'Newspaper',
  color VARCHAR(30) NOT NULL DEFAULT 'blue',
  status ENUM('published', 'draft') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_current_affairs_slug (slug),
  KEY idx_current_affairs_category_date (category, published_date),
  KEY idx_current_affairs_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS study_materials (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(220) NOT NULL,
  slug VARCHAR(240) NOT NULL,
  type ENUM('Syllabus', 'Notes', 'PDF', 'Video Class', 'Blog') NOT NULL DEFAULT 'Notes',
  exam_category VARCHAR(100) NOT NULL,
  subject VARCHAR(150) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  resource_url VARCHAR(500) NOT NULL DEFAULT '',
  is_free TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('published', 'draft') NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_study_materials_slug (slug),
  KEY idx_study_materials_type_exam (type, exam_category),
  KEY idx_study_materials_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('new', 'in_progress', 'resolved') NOT NULL DEFAULT 'new',
  admin_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_contact_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS franchise_inquiries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL DEFAULT '',
  investment_budget VARCHAR(100) NOT NULL DEFAULT '',
  message TEXT NULL,
  status ENUM('new', 'contacted', 'approved', 'rejected') NOT NULL DEFAULT 'new',
  admin_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_franchise_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
