<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_SESSION['student_id'])) {
    header('Location: login.php');
    exit;
}

if (!verifyCsrfToken($_POST['csrf_token'] ?? null)) {
    $_SESSION['flash_error'] = 'Security token mismatch. Please try submitting again.';
    header('Location: feedback.php');
    exit;
}

$studentName  = trim((string)($_POST['student_name'] ?? ''));
$yearOfStudy  = (string)($_POST['year_of_study'] ?? '');
$department   = (string)($_POST['department'] ?? '');
$studentEmail = (string)$_SESSION['student_email'];
$suggestions  = trim((string)($_POST['suggestions'] ?? ''));

if ($studentName === '' || !in_array($yearOfStudy, YEARS_OF_STUDY, true) || !in_array($department, DEPARTMENTS, true)) {
    $_SESSION['flash_error'] = 'Please complete all required student details.';
    header('Location: feedback.php');
    exit;
}

$answers = [];
$scoreSum = 0;
foreach (FEEDBACK_QUESTIONS as $key => $questionText) {
    $val = (string)($_POST[$key] ?? '');
    if (!in_array($val, RATING_OPTIONS, true)) {
        $_SESSION['flash_error'] = 'Please answer all 9 placement training feedback questions.';
        header('Location: feedback.php');
        exit;
    }
    $answers[$key] = $val;
    $scoreSum += RATING_SCORES[$val];
}

$averageScore = round($scoreSum / count(FEEDBACK_QUESTIONS), 2);
$pdo = getDbConnection();

// Prevent duplicate submissions
$check = $pdo->prepare('SELECT id FROM feedback WHERE student_email = ? LIMIT 1');
$check->execute([$studentEmail]);
if ($check->fetch()) {
    $_SESSION['flash_error'] = 'Duplicate submission prevented: you have already submitted feedback.';
    header('Location: feedback.php');
    exit;
}

$sql = 'INSERT INTO feedback (
    student_id, student_name, year_of_study, department, student_email,
    q1_useful, q2_trainer, q3_aptitude, q4_communication, q5_technical,
    q6_mock_interviews, q7_doubts, q8_schedule, q9_overall, suggestions, average_score
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';

$stmt = $pdo->prepare($sql);
$stmt->execute([
    (int)$_SESSION['student_id'],
    $studentName,
    $yearOfStudy,
    $department,
    $studentEmail,
    $answers['q1_useful'],
    $answers['q2_trainer'],
    $answers['q3_aptitude'],
    $answers['q4_communication'],
    $answers['q5_technical'],
    $answers['q6_mock_interviews'],
    $answers['q7_doubts'],
    $answers['q8_schedule'],
    $answers['q9_overall'],
    mb_substr($suggestions, 0, 1500),
    $averageScore,
]);

$_SESSION['flash_success'] = 'Thank you! Your placement training feedback has been saved successfully.';
header('Location: feedback.php');
exit;
