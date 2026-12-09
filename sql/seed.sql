-- Seed data aligned with CareerHub Frontend (Courses, Exams, Mock Tests, Current Affairs, Study Materials)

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
  'blue', 1, JSON_ARRAY('Java', 'OOP', 'Backend'), 'published'
),
(
  'Data Structures & Algorithms',
  'data-structures-and-algorithms',
  'Programming',
  'Career Hub Academy',
  'Learn DSA, solve coding problems and prepare for technical interviews.',
  65, '45 Hours', 'Intermediate', 4.80, 3100, 'Free', '',
  'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=900&q=85',
  'violet', 1, JSON_ARRAY('DSA', 'Algorithms', 'Coding'), 'published'
),
(
  'UPSC Civil Services Foundation',
  'upsc-civil-services-foundation',
  'Government Exams',
  'Career Hub Academy',
  'Build a strong foundation in polity, history, geography and general studies.',
  90, '80 Hours', 'Beginner', 4.90, 4800, 'Free', '',
  'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=900&q=85',
  'emerald', 0, JSON_ARRAY('UPSC', 'GS', 'IAS'), 'published'
),
(
  'Quantitative Aptitude Complete Course',
  'quantitative-aptitude-complete-course',
  'Aptitude',
  'Career Hub Academy',
  'Master arithmetic, algebra, number systems and quantitative reasoning.',
  55, '38 Hours', 'Beginner', 4.70, 1900, 'Free', '',
  'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=900&q=85',
  'orange', 0, JSON_ARRAY('Maths', 'SSC', 'Banking'), 'published'
),
(
  'SQL & Database Management',
  'sql-and-database-management',
  'Programming',
  'Career Hub Academy',
  'Learn SQL queries, joins, normalization, indexing and database design.',
  35, '25 Hours', 'Intermediate', 4.80, 1600, 'Free', '',
  'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=900&q=85',
  'blue', 0, JSON_ARRAY('SQL', 'Database', 'Backend'), 'published'
),
(
  'English Communication & Grammar',
  'english-communication-and-grammar',
  'Aptitude',
  'Career Hub Academy',
  'Improve grammar, vocabulary, comprehension and communication skills.',
  40, '28 Hours', 'Beginner', 4.60, 2200, 'Free', '',
  'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=900&q=85',
  'violet', 0, JSON_ARRAY('English', 'Grammar', 'Verbal'), 'published'
),
(
  'Computer Networks for GATE & Placements',
  'computer-networks-for-gate-and-placements',
  'Engineering',
  'Career Hub Academy',
  'Understand networking concepts, protocols, subnetting and OSI layers.',
  42, '30 Hours', 'Advanced', 4.90, 1300, 'Free', '',
  'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=900&q=85',
  'emerald', 0, JSON_ARRAY('CN', 'GATE', 'Networking'), 'published'
),
(
  'Logical Reasoning & Problem Solving',
  'logical-reasoning-and-problem-solving',
  'Aptitude',
  'Career Hub Academy',
  'Develop analytical thinking and solve complex reasoning questions.',
  32, '22 Hours', 'Intermediate', 4.70, 980, 'Free', '',
  'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=900&q=85',
  'orange', 0, JSON_ARRAY('Reasoning', 'Placement', 'SSC'), 'published'
)
ON DUPLICATE KEY UPDATE title = VALUES(title);

INSERT INTO exams (
  name, short_name, slug, category, description, level, subjects, tags, icon_key, color, popular, status
) VALUES
('UPSC Civil Services', 'UPSC', 'upsc', 'Government', 'Prepare for India''s most prestigious civil services examination.', 'National Level', 'General Studies, CSAT', JSON_ARRAY('IAS', 'IPS', 'IFS'), 'Landmark', 'blue', 1, 'published'),
('SSC CGL', 'SSC', 'ssc', 'Government', 'Prepare for graduate-level government jobs across central departments.', 'Graduate', 'Quant, Reasoning, English', JSON_ARRAY('CGL', 'CHSL', 'MTS'), 'Building2', 'purple', 1, 'published'),
('Banking Exams', 'BANK', 'banking', 'Government', 'Get ready for IBPS PO, Clerk, SBI PO and other banking exams.', 'Graduate', 'Reasoning, Quant, English', JSON_ARRAY('IBPS', 'SBI PO', 'RBI'), 'Calculator', 'emerald', 1, 'published'),
('Railway Exams', 'RRB', 'railway', 'Government', 'Prepare for RRB NTPC, Group D, ALP and other railway opportunities.', '10th / 12th / Graduate', 'Maths, Science, GK', JSON_ARRAY('NTPC', 'Group D', 'ALP'), 'TrainFront', 'orange', 0, 'published'),
('Defence Exams', 'DEFENCE', 'defence', 'Government', 'Prepare for NDA, CDS, AFCAT and defence entrance examinations.', '12th / Graduate', 'GK, Maths, English', JSON_ARRAY('CDS', 'NDA', 'AFCAT'), 'ShieldCheck', 'rose', 0, 'published'),
('GATE', 'GATE', 'gate', 'Engineering', 'Master technical subjects and prepare for GATE with structured learning.', 'Graduate', 'Core Engineering Subjects', JSON_ARRAY('CSE', 'ECE', 'ME'), 'GraduationCap', 'blue', 1, 'published'),
('JEE Main', 'JEE', 'jee-main', 'Engineering', 'Prepare for engineering admissions with structured practice.', '12th', 'Physics, Chemistry, Maths', JSON_ARRAY('JEE', 'BTech'), 'BookOpen', 'purple', 1, 'published'),
('JEE Advanced', 'JEE ADV', 'jee-advanced', 'Engineering', 'Take your engineering entrance preparation to the next level.', '12th', 'Physics, Chemistry, Maths', JSON_ARRAY('IIT', 'JEE ADV'), 'Target', 'orange', 0, 'published'),
('Campus Placements', 'PLACEMENTS', 'placements', 'Private & IT', 'Prepare for aptitude rounds, technical interviews and HR rounds.', 'Students / Freshers', 'Aptitude, Coding, HR', JSON_ARRAY('Aptitude', 'Coding', 'HR'), 'BriefcaseBusiness', 'emerald', 1, 'published'),
('Coding Interviews', 'CODING', 'coding', 'Private & IT', 'Practice DSA, problem solving and technical interview questions.', 'All Levels', 'DSA, Java, C++, Python', JSON_ARRAY('DSA', 'Java', 'Python'), 'Code2', 'blue', 1, 'published'),
('Aptitude Tests', 'APTITUDE', 'aptitude', 'Private & IT', 'Improve quantitative aptitude, logical reasoning and verbal ability.', 'All Levels', 'Quant, Reasoning, English', JSON_ARRAY('Quant', 'Reasoning', 'Verbal'), 'Calculator', 'purple', 0, 'published')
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
