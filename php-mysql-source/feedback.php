<?php
require_once __DIR__ . '/config.php';

if (empty($_SESSION['student_id'])) {
    header('Location: login.php');
    exit;
}

$pdo = getDbConnection();
$studentEmail = (string)$_SESSION['student_email'];

// Check for existing submission (Duplicate Prevention)
$dupStmt = $pdo->prepare('SELECT * FROM feedback WHERE student_email = ? LIMIT 1');
$dupStmt->execute([$studentEmail]);
$existing = $dupStmt->fetch();

$flashSuccess = $_SESSION['flash_success'] ?? '';
$flashError   = $_SESSION['flash_error'] ?? '';
unset($_SESSION['flash_success'], $_SESSION['flash_error']);
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Student Feedback Form - Placement Training</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="feedback.php" class="brand">Placement Feedback</a>
      <nav class="nav-links">
        <a href="feedback.php" class="active">Feedback Form</a>
        <a href="admin_login.php">Admin Portal</a>
        <a href="logout.php">Sign Out</a>
      </nav>
    </div>
  </header>

  <main class="container page-wrap">
    <?php if ($flashSuccess !== ''): ?>
      <div class="alert alert-success" role="status"><?= e($flashSuccess) ?></div>
    <?php endif; ?>
    <?php if ($flashError !== ''): ?>
      <div class="alert alert-error" role="alert"><?= e($flashError) ?></div>
    <?php endif; ?>

    <?php if ($existing): ?>
      <section class="card">
        <div class="card-header">
          <p class="kicker">Submission Recorded</p>
          <h1>Placement Training Feedback Submitted</h1>
          <p class="subtitle">
            Only one submission is allowed per student email (<?= e($existing['student_email']) ?>).
            Submitted on <?= e($existing['submitted_at']) ?>.
          </p>
        </div>
        <div class="summary-grid">
          <div><span class="meta-label">Student Name</span><strong><?= e($existing['student_name']) ?></strong></div>
          <div><span class="meta-label">Year of Study</span><strong><?= e($existing['year_of_study']) ?></strong></div>
          <div><span class="meta-label">Department</span><strong><?= e($existing['department']) ?></strong></div>
          <div><span class="meta-label">Mean Score</span><strong><?= e((string)$existing['average_score']) ?> / 4.00</strong></div>
        </div>
        <div class="submitted-list">
          <?php $num = 1; foreach (FEEDBACK_QUESTIONS as $key => $question): ?>
            <div class="submitted-row">
              <span><strong>Q<?= $num++ ?>.</strong> <?= e($question) ?></span>
              <span class="rating-text"><?= e($existing[$key]) ?></span>
            </div>
          <?php endforeach; ?>
        </div>
        <?php if (!empty($existing['suggestions'])): ?>
          <div class="suggestions-box">
            <h3>Your Suggestions</h3>
            <p><?= e($existing['suggestions']) ?></p>
          </div>
        <?php endif; ?>
      </section>
    <?php else: ?>
      <form method="POST" action="submit_feedback.php" id="feedbackForm" novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(getCsrfToken()) ?>">

        <section class="card">
          <div class="card-header">
            <p class="kicker">Section 1 · Academic Profile</p>
            <h1>Student Details</h1>
          </div>
          <div class="grid-2">
            <div class="form-group">
              <label for="student_name">Student Name <span class="req">*</span></label>
              <input type="text" id="student_name" name="student_name" value="<?= e((string)$_SESSION['student_name']) ?>" required>
            </div>
            <div class="form-group">
              <label for="student_email">Email Address <span class="req">*</span></label>
              <input type="email" id="student_email" name="student_email" value="<?= e($studentEmail) ?>" readonly required>
            </div>
            <div class="form-group">
              <label for="year_of_study">Year of Study <span class="req">*</span></label>
              <select id="year_of_study" name="year_of_study" required>
                <?php foreach (YEARS_OF_STUDY as $yr): ?>
                  <option value="<?= e($yr) ?>" <?= ($_SESSION['student_year'] ?? '') === $yr ? 'selected' : '' ?>><?= e($yr) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
            <div class="form-group">
              <label for="department">Department <span class="req">*</span></label>
              <select id="department" name="department" required>
                <?php foreach (DEPARTMENTS as $dept): ?>
                  <option value="<?= e($dept) ?>" <?= ($_SESSION['student_dept'] ?? '') === $dept ? 'selected' : '' ?>><?= e($dept) ?></option>
                <?php endforeach; ?>
              </select>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <p class="kicker">Section 2 · Training Evaluation</p>
            <h2>Placement Training Feedback Questions</h2>
            <p class="subtitle">Please select one option for every question.</p>
          </div>

          <?php $num = 1; foreach (FEEDBACK_QUESTIONS as $key => $question): ?>
            <fieldset class="question-block">
              <legend><span class="q-num">Q<?= $num++ ?>.</span> <?= e($question) ?> <span class="req">*</span></legend>
              <div class="radio-grid">
                <?php foreach (RATING_OPTIONS as $option): ?>
                  <label class="radio-option">
                    <input type="radio" name="<?= e($key) ?>" value="<?= e($option) ?>" required>
                    <span><?= e($option) ?></span>
                  </label>
                <?php endforeach; ?>
              </div>
            </fieldset>
          <?php endforeach; ?>
        </section>

        <section class="card">
          <div class="card-header">
            <p class="kicker">Section 3 · Open Feedback</p>
            <h2>Suggestions &amp; Comments</h2>
          </div>
          <div class="form-group">
            <label for="suggestions">Suggestions for Improving Placement Training</label>
            <textarea id="suggestions" name="suggestions" rows="4" maxlength="1500" placeholder="Enter your suggestions and comments..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary">Submit Feedback</button>
        </section>
      </form>
    <?php endif; ?>
  </main>

  <script src="app.js"></script>
</body>
</html>
