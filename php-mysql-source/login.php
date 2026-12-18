<?php
require_once __DIR__ . '/config.php';

if (!empty($_SESSION['student_id'])) {
    header('Location: feedback.php');
    exit;
}

$error = '';
$email = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? null)) {
        $error = 'Invalid session token. Please refresh and try again.';
    } else {
        $email = trim((string)($_POST['email'] ?? ''));
        $password = (string)($_POST['password'] ?? '');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $error = 'Please enter a valid email address.';
        } elseif ($password === '') {
            $error = 'Please enter your password.';
        } else {
            $pdo = getDbConnection();
            $stmt = $pdo->prepare('SELECT id, full_name, email, password_hash, department, year_of_study FROM students WHERE email = ? LIMIT 1');
            $stmt->execute([$email]);
            $student = $stmt->fetch();

            if ($student && password_verify($password, $student['password_hash'])) {
                session_regenerate_id(true);
                $_SESSION['student_id']    = (int)$student['id'];
                $_SESSION['student_name']  = $student['full_name'];
                $_SESSION['student_email'] = $student['email'];
                $_SESSION['student_dept']  = $student['department'];
                $_SESSION['student_year']  = $student['year_of_study'];
                header('Location: feedback.php');
                exit;
            } else {
                $error = 'Invalid email address or password.';
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Student Login - Placement Training Feedback</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="login.php" class="brand">Placement Feedback</a>
      <nav class="nav-links">
        <a href="login.php" class="active">Student Login</a>
        <a href="feedback.php">Feedback Form</a>
        <a href="admin_login.php">Admin Portal</a>
      </nav>
    </div>
  </header>

  <main class="container page-wrap narrow">
    <section class="card">
      <div class="card-header">
        <p class="kicker">Training &amp; Placement Cell</p>
        <h1>Student Login</h1>
        <p class="subtitle">Sign in with your college email and password to submit placement training feedback.</p>
      </div>

      <?php if ($error !== ''): ?>
        <div class="alert alert-error" role="alert"><?= e($error) ?></div>
      <?php endif; ?>

      <form method="POST" action="login.php" id="studentLoginForm" novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(getCsrfToken()) ?>">

        <div class="form-group">
          <label for="email">Email Address <span class="req">*</span></label>
          <input type="email" id="email" name="email" value="<?= e($email) ?>" placeholder="student@college.edu" required>
        </div>

        <div class="form-group">
          <label for="password">Password <span class="req">*</span></label>
          <input type="password" id="password" name="password" placeholder="Enter your password" required>
        </div>

        <button type="submit" class="btn btn-primary btn-block">Login</button>
      </form>

      <div class="card-footer-link">
        <span>Placement Cell Administrator?</span>
        <a href="admin_login.php">Admin Login</a>
      </div>
    </section>
  </main>

  <script src="app.js"></script>
</body>
</html>
