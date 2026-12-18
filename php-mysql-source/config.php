<?php
// config.php - Database Connection, Session, and Shared Definitions
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

define('DB_HOST', '127.0.0.1');
define('DB_NAME', 'placement_feedback_db');
define('DB_USER', 'root');
define('DB_PASS', '');

function getDbConnection(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    }
    return $pdo;
}

function e(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function getCsrfToken(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verifyCsrfToken(?string $token): bool {
    return is_string($token)
        && isset($_SESSION['csrf_token'])
        && hash_equals($_SESSION['csrf_token'], $token);
}

const FEEDBACK_QUESTIONS = [
    'q1_useful'          => 'Was the placement training programme useful?',
    'q2_trainer'         => 'Was the trainer effective in explaining concepts?',
    'q3_aptitude'        => 'Did aptitude training improve your problem-solving skills?',
    'q4_communication'   => 'Did communication training improve your confidence?',
    'q5_technical'       => 'Were technical training sessions helpful?',
    'q6_mock_interviews' => 'Were mock interviews useful?',
    'q7_doubts'          => 'Were your doubts clarified properly?',
    'q8_schedule'        => 'Was the training schedule convenient?',
    'q9_overall'         => 'Are you satisfied with the overall placement training?',
];

const RATING_OPTIONS = ['Very Good', 'Good', 'Average', 'Bad'];
const RATING_SCORES  = ['Very Good' => 4, 'Good' => 3, 'Average' => 2, 'Bad' => 1];
const YEARS_OF_STUDY = ['Second Year', 'Third Year', 'Final Year'];
const DEPARTMENTS    = [
    'Computer Science & Engineering',
    'Information Technology',
    'Electronics & Communication',
    'Electrical & Electronics',
    'Mechanical Engineering',
    'Civil Engineering',
];
