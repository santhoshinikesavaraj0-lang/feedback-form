<?php
require_once __DIR__ . '/config.php';

if (empty($_SESSION['admin_id'])) {
    header('Location: admin_login.php');
    exit;
}

$pdo = getDbConnection();

$selectedDept = trim((string)($_GET['department'] ?? 'ALL'));
$selectedYear = trim((string)($_GET['year_of_study'] ?? 'ALL'));

$whereClauses = [];
$params = [];

if ($selectedDept !== 'ALL' && in_array($selectedDept, DEPARTMENTS, true)) {
    $whereClauses[] = 'department = ?';
    $params[] = $selectedDept;
}
if ($selectedYear !== 'ALL' && in_array($selectedYear, YEARS_OF_STUDY, true)) {
    $whereClauses[] = 'year_of_study = ?';
    $params[] = $selectedYear;
}

$whereSql = count($whereClauses) > 0 ? ('WHERE ' . implode(' AND ', $whereClauses)) : '';

$stmt = $pdo->prepare("SELECT * FROM feedback {$whereSql} ORDER BY submitted_at DESC");
$stmt->execute($params);
$records = $stmt->fetchAll();

$totalResponses = count($records);
$overallAvg = 0.0;
$ratingTotals = ['Very Good' => 0, 'Good' => 0, 'Average' => 0, 'Bad' => 0];
$questionStats = [];

foreach (FEEDBACK_QUESTIONS as $key => $label) {
    $questionStats[$key] = [
        'label' => $label,
        'Very Good' => 0,
        'Good' => 0,
        'Average' => 0,
        'Bad' => 0,
    ];
}

foreach ($records as $row) {
    $overallAvg += (float)$row['average_score'];
    foreach (FEEDBACK_QUESTIONS as $key => $label) {
        $val = $row[$key];
        if (isset($ratingTotals[$val])) {
            $ratingTotals[$val]++;
            $questionStats[$key][$val]++;
        }
    }
}

$meanScore = $totalResponses > 0 ? round($overallAvg / $totalResponses, 2) : 0;
$totalCast = array_sum($ratingTotals);
$positivePct = $totalCast > 0 ? round((($ratingTotals['Very Good'] + $ratingTotals['Good']) / $totalCast) * 100) : 0;
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Dashboard - Placement Training Feedback</title>
  <link rel="stylesheet" href="styles.css">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="admin_dashboard.php" class="brand">Placement Feedback</a>
      <nav class="nav-links">
        <a href="admin_dashboard.php" class="active">Admin Dashboard</a>
        <a href="logout.php">Sign Out</a>
      </nav>
    </div>
  </header>

  <main class="container page-wrap">
    <div class="dashboard-head">
      <div>
        <p class="kicker">Admin Analytics · <?= e((string)$_SESSION['admin_name']) ?></p>
        <h1>Placement Training Feedback Dashboard</h1>
      </div>
    </div>

    <!-- Filter Form -->
    <form method="GET" action="admin_dashboard.php" class="card filter-bar">
      <div class="form-group">
        <label for="department">Department</label>
        <select name="department" id="department">
          <option value="ALL">All Departments</option>
          <?php foreach (DEPARTMENTS as $dept): ?>
            <option value="<?= e($dept) ?>" <?= $selectedDept === $dept ? 'selected' : '' ?>><?= e($dept) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="form-group">
        <label for="year_of_study">Year of Study</label>
        <select name="year_of_study" id="year_of_study">
          <option value="ALL">All Years</option>
          <?php foreach (YEARS_OF_STUDY as $yr): ?>
            <option value="<?= e($yr) ?>" <?= $selectedYear === $yr ? 'selected' : '' ?>><?= e($yr) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="filter-actions">
        <button type="submit" class="btn btn-primary">Apply Filter</button>
        <a href="admin_dashboard.php" class="btn btn-outline">Reset</a>
      </div>
    </form>

    <!-- Summary KPI Strip -->
    <section class="kpi-grid">
      <div class="kpi-card">
        <span class="meta-label">Total Submissions</span>
        <strong class="kpi-value"><?= $totalResponses ?></strong>
      </div>
      <div class="kpi-card">
        <span class="meta-label">Positive Rating Rate</span>
        <strong class="kpi-value blue"><?= $positivePct ?>%</strong>
      </div>
      <div class="kpi-card">
        <span class="meta-label">Mean Rating Score</span>
        <strong class="kpi-value"><?= number_format($meanScore, 2) ?> / 4.00</strong>
      </div>
    </section>

    <!-- Charts -->
    <section class="charts-grid">
      <div class="card">
        <h2>Overall Rating Distribution</h2>
        <canvas id="overallChart" height="220"></canvas>
      </div>
      <div class="card">
        <h2>Question-wise Positive Responses</h2>
        <canvas id="questionChart" height="220"></canvas>
      </div>
    </section>

    <!-- All Feedback Records Table -->
    <section class="card">
      <h2>Student Feedback Records</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Department</th>
              <th>Year</th>
              <th>Overall</th>
              <th>Mean Score</th>
              <th>Suggestions</th>
              <th>Submitted</th>
            </tr>
          </thead>
          <tbody>
            <?php if ($totalResponses === 0): ?>
              <tr><td colspan="7" class="empty-cell">No feedback records match the selected filters.</td></tr>
            <?php else: ?>
              <?php foreach ($records as $row): ?>
                <tr>
                  <td>
                    <strong><?= e($row['student_name']) ?></strong><br>
                    <small><?= e($row['student_email']) ?></small>
                  </td>
                  <td><?= e($row['department']) ?></td>
                  <td><?= e($row['year_of_study']) ?></td>
                  <td><?= e($row['q9_overall']) ?></td>
                  <td class="mono"><?= e((string)$row['average_score']) ?></td>
                  <td><?= e((string)($row['suggestions'] ?: '—')) ?></td>
                  <td class="mono"><?= e(substr((string)$row['submitted_at'], 0, 10)) ?></td>
                </tr>
              <?php endforeach; ?>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </section>
  </main>

  <script>
    const overallCounts = <?= json_encode(array_values($ratingTotals)) ?>;
    new Chart(document.getElementById('overallChart'), {
      type: 'doughnut',
      data: {
        labels: ['Very Good', 'Good', 'Average', 'Bad'],
        datasets: [{
          data: overallCounts,
          backgroundColor: ['#1d4ed8', '#3b82f6', '#94a3b8', '#ef4444']
        }]
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });

    const qLabels = <?= json_encode(array_map(fn($i) => 'Q' . ($i + 1), array_keys(array_values($questionStats)))) ?>;
    const qVeryGood = <?= json_encode(array_map(fn($s) => $s['Very Good'], array_values($questionStats))) ?>;
    const qGood = <?= json_encode(array_map(fn($s) => $s['Good'], array_values($questionStats))) ?>;
    const qAvg = <?= json_encode(array_map(fn($s) => $s['Average'], array_values($questionStats))) ?>;
    const qBad = <?= json_encode(array_map(fn($s) => $s['Bad'], array_values($questionStats))) ?>;

    new Chart(document.getElementById('questionChart'), {
      type: 'bar',
      data: {
        labels: qLabels,
        datasets: [
          { label: 'Very Good', data: qVeryGood, backgroundColor: '#1d4ed8' },
          { label: 'Good', data: qGood, backgroundColor: '#3b82f6' },
          { label: 'Average', data: qAvg, backgroundColor: '#94a3b8' },
          { label: 'Bad', data: qBad, backgroundColor: '#ef4444' }
        ]
      },
      options: {
        responsive: true,
        scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }
      }
    });
  </script>
</body>
</html>
