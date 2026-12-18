<?php
require_once __DIR__ . '/config.php';

if (!empty($_SESSION['admin_id'])) {
    header('Location: admin_dashboard.php');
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

        $pdo = getDbConnection();
        $stmt = $pdo->prepare('SELECT id, full_name, email, password_hash, role FROM admins WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $admin = $stmt->fetch();

        if ($admin && password_verify($password, $admin['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['admin_id']    = (int)$admin['id'];
            $_SESSION['admin_name']  = $admin['full_name'];
            $_SESSION['admin_email'] = $admin['email'];
            $_SESSION['admin_role']  = $admin['role'];
            header('Location: admin_dashboard.php');
            exit;
        } else {
            $error = 'Invalid administrator email or password.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Login - Placement Training Feedback</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="login.php" class="brand">Placement Feedback</a>
      <nav class="nav-links">
        <a href="login.php">Student Login</a>
        <a href="admin_login.php" class="active">Admin Portal</a>
      </nav>
    </div>
  </header>

  <main class="container page-wrap narrow">
    <section class="card">
      <div class="card-header">
        <p class="kicker">Training &amp; Placement Cell</p>
        <h1>Admin Login</h1>
        <p class="subtitle">Sign in to view placement training feedback summaries and analytics.</p>
      </div>

      <?php if ($error !== ''): ?>
        <div class="alert alert-error" role="alert"><?= e($error) ?></div>
      <?php endif; ?>

      <form method="POST" action="admin_login.php" novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(getCsrfToken()) ?>">

        <div class="form-group">
          <label for="admin_email">Administrator Email <span class="req">*</span></label>
          <input type="email" id="admin_email" name="email" value="<?= e($email) ?>" placeholder="admin@college.edu" required>
        </div>

        <div class="form-group">
          <label for="admin_password">Password <span class="req">*</span></label>
          <input type="password" id="admin_password" name="password" placeholder="Enter admin password" required>
        </div>

        <button type="submit" class="btn btn-primary btn-block">Sign In to Dashboard</button>
      </form>
    </section>
  </main>
</body>
</html>
