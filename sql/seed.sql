
-- CareerHub Seed Data
-- Compatible with older MySQL versions

INSERT INTO courses (
  title, slug, category, instructor, description, lessons, duration, level,
  rating, students_count, price, original_price, image_url, color, featured, tags, status
) VALUES
(
  'Complete Java Programming Masterclass',
  'complete-java-programming-masterclass',
  'Programming',
  'Career Hub Academy',
  'Master Java from fundamentals to OOP, collections and advanced concepts.',
  48, '32 Hours', 'Beginner', 4.90, 2400, 'Free', '',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&q=85',
  'blue', 1, '["Java", "OOP", "Backend"]', 'published'
),
(
  'Data Structures & Algorithms',
  'data-structures-and-algorithms',
  'Programming',
  'Career Hub Academy',
  'Learn DSA, solve coding problems and prepare for technical interviews.',
  65, '45 Hours', 'Intermediate', 4.80, 3100, 'Free', '',
  'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=900&q=85',
  'violet', 1, '["DSA", "Algorithms", "Coding"]', 'published'
),
(
  'UPSC Civil Services Foundation',
  'upsc-civil-services-foundation',
  'Government Exams',
  'Career Hub Academy',
  'Build a strong foundation in polity, history, geography and general studies.',
  90, '80 Hours', 'Beginner', 4.90, 4800, 'Free', '',
  'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=900&q=85',
  'emerald', 0, '["UPSC", "GS", "IAS"]', 'published'
),
(
  'Quantitative Aptitude Complete Course',
  'quantitative-aptitude-complete-course',
  'Aptitude',
  'Career Hub Academy',
  'Master arithmetic, algebra, number systems and quantitative reasoning.',
  55, '38 Hours', 'Beginner', 4.70, 1900, 'Free', '',
  'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=900&q=85',
  'orange', 0, '["Maths", "SSC", "Banking"]', 'published'
),
(
  'SQL & Database Management',
  'sql-and-database-management',
  'Programming',
  'Career Hub Academy',
  'Learn SQL queries, joins, normalization, indexing and database design.',
  35, '25 Hours', 'Intermediate', 4.80, 1600, 'Free', '',
  'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=900&q=85',
  'blue', 0, '["SQL", "Database", "Backend"]', 'published'
),
(
  'English Communication & Grammar',
  'english-communication-and-grammar',
  'Aptitude',
  'Career Hub Academy',
  'Improve grammar, vocabulary, comprehension and communication skills.',
  40, '28 Hours', 'Beginner', 4.60, 2200, 'Free', '',
  'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=900&q=85',
  'violet', 0, '["English", "Grammar", "Verbal"]', 'published'
),
(
  'Computer Networks for GATE & Placements',
  'computer-networks-for-gate-and-placements',
  'Engineering',
  'Career Hub Academy',
  'Understand networking concepts, protocols, subnetting and OSI layers.',
  42, '30 Hours', 'Advanced', 4.90, 1300, 'Free', '',
  'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=900&q=85',
  'emerald', 0, '["CN", "GATE", "Networking"]', 'published'
),
(
  'Logical Reasoning & Problem Solving',
  'logical-reasoning-and-problem-solving',
  'Aptitude',
  'Career Hub Academy',
  'Develop analytical thinking and solve complex reasoning questions.',
  32, '22 Hours', 'Intermediate', 4.70, 980, 'Free', '',
  'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=900&q=85',
  'orange', 0, '["Reasoning", "Placement", "SSC"]', 'published'
)
ON DUPLICATE KEY UPDATE title = VALUES(title);


INSERT INTO exams (
  name, short_name, slug, category, description, level, subjects, tags, icon_key, color, popular, status
) VALUES
('UPSC Civil Services', 'UPSC', 'upsc', 'Government', 'Prepare for India''s most prestigious civil services examination.', 'National Level', 'General Studies, CSAT', '["IAS", "IPS", "IFS"]', 'Landmark', 'blue', 1, 'published'),
('SSC CGL', 'SSC', 'ssc', 'Government', 'Prepare for graduate-level government jobs across central departments.', 'Graduate', 'Quant, Reasoning, English', '["CGL", "CHSL", "MTS"]', 'Building2', 'purple', 1, 'published'),
('Banking Exams', 'BANK', 'banking', 'Government', 'Get ready for IBPS PO, Clerk, SBI PO and other banking exams.', 'Graduate', 'Reasoning, Quant, English', '["IBPS", "SBI PO", "RBI"]', 'Calculator', 'emerald', 1, 'published'),
('Railway Exams', 'RRB', 'railway', 'Government', 'Prepare for RRB NTPC, Group D, ALP and other railway opportunities.', '10th / 12th / Graduate', 'Maths, Science, GK', '["NTPC", "Group D", "ALP"]', 'TrainFront', 'orange', 0, 'published'),
('Defence Exams', 'DEFENCE', 'defence', 'Government', 'Prepare for NDA, CDS, AFCAT and defence entrance examinations.', '12th / Graduate', 'GK, Maths, English', '["CDS", "NDA", "AFCAT"]', 'ShieldCheck', 'rose', 0, 'published'),
('GATE', 'GATE', 'gate', 'Engineering', 'Master technical subjects and prepare for GATE with structured learning.', 'Graduate', 'Core Engineering Subjects', '["CSE", "ECE", "ME"]', 'GraduationCap', 'blue', 1, 'published'),
('JEE Main', 'JEE', 'jee-main', 'Engineering', 'Prepare for engineering admissions with structured practice.', '12th', 'Physics, Chemistry, Maths', '["JEE", "BTech"]', 'BookOpen', 'purple', 1, 'published'),
('JEE Advanced', 'JEE ADV', 'jee-advanced', 'Engineering', 'Take your engineering entrance preparation to the next level.', '12th', 'Physics, Chemistry, Maths', '["IIT", "JEE ADV"]', 'Target', 'orange', 0, 'published'),
('Campus Placements', 'PLACEMENTS', 'placements', 'Private & IT', 'Prepare for aptitude rounds, technical interviews and HR rounds.', 'Students / Freshers', 'Aptitude, Coding, HR', '["Aptitude", "Coding", "HR"]', 'BriefcaseBusiness', 'emerald', 1, 'published'),
('Coding Interviews', 'CODING', 'coding', 'Private & IT', 'Practice DSA, problem solving and technical interview questions.', 'All Levels', 'DSA, Java, C++, Python', '["DSA", "Java", "Python"]', 'Code2', 'blue', 1, 'published'),
('Aptitude Tests', 'APTITUDE', 'aptitude', 'Private & IT', 'Improve quantitative aptitude, logical reasoning and verbal ability.', 'All Levels', 'Quant, Reasoning, English', '["Quant", "Reasoning", "Verbal"]', 'Calculator', 'purple', 0, 'published')
ON DUPLICATE KEY UPDATE name = VALUES(name);


INSERT INTO mock_tests (
  title, slug, exam_id, exam_category, subject, questions_count, duration_minutes,
  total_marks, difficulty, attempts_count, tag, color, is_free, price, status
) VALUES
('UPSC Prelims Mock Test 01', 'upsc-prelims-mock-test-01', (SELECT id FROM exams WHERE slug = 'upsc' LIMIT 1), 'UPSC', 'General Studies', 100, 120, 200, 'Hard', 12500, 'Most Popular', 'blue', 1, 0.00, 'published'),
('SSC CGL Tier 1 Practice Test', 'ssc-cgl-tier-1-practice-test', (SELECT id FROM exams WHERE slug = 'ssc' LIMIT 1), 'SSC', 'Quantitative Aptitude', 100, 60, 200, 'Medium', 18200, 'Trending', 'purple', 1, 0.00, 'published'),
('Bank PO Preliminary Mock', 'bank-po-preliminary-mock', (SELECT id FROM exams WHERE slug = 'banking' LIMIT 1), 'Banking', 'Reasoning & Aptitude', 100, 60, 100, 'Medium', 9800, 'Popular', 'emerald', 1, 0.00, 'published'),
('RRB NTPC Full Length Test', 'rrb-ntpc-full-length-test', (SELECT id FROM exams WHERE slug = 'railway' LIMIT 1), 'Railway', 'General Awareness', 100, 90, 100, 'Easy', 7400, '', 'orange', 1, 0.00, 'published'),
('GATE CSE Mock Test 01', 'gate-cse-mock-test-01', (SELECT id FROM exams WHERE slug = 'gate' LIMIT 1), 'Engineering', 'Computer Science', 65, 180, 100, 'Hard', 6200, 'Recommended', 'blue', 1, 0.00, 'published'),
('Java Programming Assessment', 'java-programming-assessment', (SELECT id FROM exams WHERE slug = 'coding' LIMIT 1), 'Programming', 'Java & OOPs', 50, 60, 100, 'Medium', 5100, 'New', 'purple', 1, 0.00, 'published'),
('SSC CHSL Practice Set', 'ssc-chsl-practice-set', (SELECT id FROM exams WHERE slug = 'ssc' LIMIT 1), 'SSC', 'General Intelligence', 100, 60, 200, 'Easy', 8600, '', 'emerald', 1, 0.00, 'published'),
('GATE CSE Advanced Test', 'gate-cse-advanced-test', (SELECT id FROM exams WHERE slug = 'gate' LIMIT 1), 'Engineering', 'DSA & Algorithms', 65, 180, 100, 'Hard', 3900, '', 'orange', 1, 0.00, 'published')
ON DUPLICATE KEY UPDATE title = VALUES(title);


INSERT INTO current_affairs (
  title, slug, category, summary, content, published_date, icon_key, color, status
) VALUES
(
  'National developments and important government initiatives',
  'national-developments-and-initiatives',
  'National',
  'Stay informed about policies, public initiatives and important national events.',
  'Detailed coverage of recent national policies, governance reforms, infrastructure schemes, and constitutional updates relevant for UPSC, SSC, and state PCS examinations.',
  CURRENT_DATE, 'Landmark', 'blue', 'published'
),
(
  'Global events, international relations and world affairs',
  'global-events-and-world-affairs',
  'International',
  'Understand important global developments and international cooperation.',
  'Comprehensive brief on bilateral summits, multilateral organizations, global treaties, and geopolitical shifts important for competitive exams.',
  CURRENT_DATE, 'Globe2', 'violet', 'published'
),
(
  'Economy, banking and financial developments',
  'economy-banking-and-financial-developments',
  'Economy',
  'Follow economic indicators, financial policies and banking updates.',
  'Key highlights of monetary policy decisions, inflation metrics, fiscal indicators, and banking sector updates for IBPS, SBI, RBI, and UPSC aspirants.',
  CURRENT_DATE, 'TrendingUp', 'emerald', 'published'
)
ON DUPLICATE KEY UPDATE title = VALUES(title);


INSERT INTO study_materials (
  title, slug, type, exam_category, subject, description, resource_url, is_free, status
) VALUES
('UPSC Prelims & Mains Complete Syllabus', 'upsc-prelims-mains-syllabus', 'Syllabus', 'UPSC', 'General Studies', 'Complete topic-wise breakdown of UPSC Civil Services Prelims and Mains syllabus.', '/syllabus/upsc', 1, 'published'),
('DSA & Coding Interview Handbook', 'dsa-coding-interview-handbook', 'PDF', 'Private & IT', 'Data Structures', 'Structured revision guide covering arrays, trees, graphs, dynamic programming, and system design basics.', '/study-material/dsa-handbook', 1, 'published'),
('Quantitative Aptitude Formula Sheet', 'quantitative-aptitude-formula-sheet', 'Notes', 'SSC', 'Mathematics', 'Quick revision formulas and shortcut methods for SSC CGL and Banking exams.', '/study-material/quant-formulas', 1, 'published')
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO institutions (name, slug, code, email, phone, city, plan, status, is_verified, max_students) VALUES
('CareerHub Flagship Academy', 'careerhub-flagship-academy', 'CH-ACADEMY', 'academy@careerhub.com', '+91 9876543210', 'New Delhi', 'enterprise', 'active', 1, 5000),
('Apex Competitive Institute', 'apex-competitive-institute', 'APEX-2026', 'director@apexinstitute.in', '+91 9811122233', 'Bengaluru', 'pro', 'active', 1, 1000)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO video_classes (
  institution_id, title, slug, subject, category, instructor, description, level, thumbnail_url, duration_label, is_free, price, status
) VALUES
(
  (SELECT id FROM institutions WHERE slug = 'careerhub-flagship-academy' LIMIT 1),
  'Indian Polity & Constitution Complete Foundation',
  'indian-polity-constitution-foundation',
  'General Studies',
  'Government',
  'Prof. Arvind Mehta',
  'Master constitutional articles, parliament, judiciary, and governance for UPSC & State PSC.',
  'Beginner',
  'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=900&q=85',
  '42 Hours',
  1, 0.00, 'published'
),
(
  (SELECT id FROM institutions WHERE slug = 'careerhub-flagship-academy' LIMIT 1),
  'Data Structures & Algorithms Live + Video Batch',
  'dsa-live-video-batch',
  'Coding & DSA',
  'Private & IT',
  'Siddharth Verma',
  'Step-by-step video lectures covering arrays, linked lists, trees, graphs, and dynamic programming.',
  'Intermediate',
  'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=900&q=85',
  '54 Hours',
  1, 0.00, 'published'
),
(
  (SELECT id FROM institutions WHERE slug = 'apex-competitive-institute' LIMIT 1),
  'Quantitative Aptitude Speed & Shortcuts Batch',
  'quant-speed-shortcuts-batch',
  'Mathematics',
  'Government',
  'Ritu Sharma',
  'Fast calculation tricks, percentage, ratio, algebra, and geometry for SSC & Banking.',
  'Intermediate',
  'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=900&q=85',
  '30 Hours',
  1, 0.00, 'published'
)
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO live_sessions (
  institution_id, video_class_id, title, subject, category, host_name, description, scheduled_at, duration_minutes, meeting_url, meeting_room_code, status
) VALUES
(
  (SELECT id FROM institutions WHERE slug = 'careerhub-flagship-academy' LIMIT 1),
  (SELECT id FROM video_classes WHERE slug = 'indian-polity-constitution-foundation' LIMIT 1),
  'UPSC Polity Live Doubt Clearing & PYQ Marathon',
  'Indian Polity',
  'Government',
  'Prof. Arvind Mehta',
  'Interactive live discussion on Fundamental Rights, DPSP, and Prelims PYQs.',
  DATE_ADD(NOW(), INTERVAL 15 MINUTE),
  90,
  'https://meet.jit.si/CareerHub-Polity-Live-01',
  'CH-LIVE-POLITY',
  'live'
),
(
  (SELECT id FROM institutions WHERE slug = 'careerhub-flagship-academy' LIMIT 1),
  (SELECT id FROM video_classes WHERE slug = 'dsa-live-video-batch' LIMIT 1),
  'Graph Algorithms & Dynamic Programming Live Workshop',
  'DSA & Coding',
  'Private & IT',
  'Siddharth Verma',
  'Solve top product-company graph and DP problems live with complexity walkthroughs.',
  DATE_ADD(NOW(), INTERVAL 1 DAY),
  75,
  'https://meet.jit.si/CareerHub-DSA-Live-02',
  'CH-LIVE-DSA',
  'scheduled'
),
(
  (SELECT id FROM institutions WHERE slug = 'apex-competitive-institute' LIMIT 1),
  (SELECT id FROM video_classes WHERE slug = 'quant-speed-shortcuts-batch' LIMIT 1),
  'SSC CGL Tier-1 Quant Speed Booster Session',
  'Quantitative Aptitude',
  'Government',
  'Ritu Sharma',
  'Solve 40 high-frequency SSC arithmetic questions in 35 minutes.',
  DATE_ADD(NOW(), INTERVAL 2 DAY),
  60,
  'https://meet.jit.si/CareerHub-Quant-Live-03',
  'CH-LIVE-QUANT',
  'scheduled'
)
ON DUPLICATE KEY UPDATE title = VALUES(title);
