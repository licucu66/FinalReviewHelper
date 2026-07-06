function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function createStatsModule(api, elements) {
  function renderStatsSummary(stats) {
    elements.summary.innerHTML = `
      <div class="stats-grid">
        <div class="stats-item">
          <span>总题数</span>
          <strong>${stats.total_questions}</strong>
        </div>
        <div class="stats-item">
          <span>掌握数</span>
          <strong>${stats.mastered_count}</strong>
        </div>
        <div class="stats-item">
          <span>薄弱数</span>
          <strong>${stats.wrong_questions_count}</strong>
        </div>
      </div>
    `;
  }

  function renderChapterStats(chapterStats) {
    if (!chapterStats.length) {
      elements.chapterStats.className = "chapter-stats empty-state";
      elements.chapterStats.textContent = "暂无章节数据。";
      return;
    }

    elements.chapterStats.className = "chapter-stats";
    elements.chapterStats.innerHTML = chapterStats
      .map(
        (item) => `
          <div class="chapter-bar">
            <div class="browse-toggle">
              <div>
                <strong>${escapeHtml(item.title)}</strong>
                <div class="helper-text">总题数 ${item.total} · 错题 ${item.wrong}</div>
              </div>
              <span>${item.accuracy}%</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width: ${item.accuracy}%"></div>
            </div>
          </div>
        `
      )
      .join("");
  }

  function renderWrongQuestions(rows) {
    if (!rows.length) {
      elements.table.className = "table-wrapper empty-state";
      elements.table.textContent = "目前没有错题记录。";
      return;
    }

    elements.table.className = "table-wrapper";
    elements.table.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>章节</th>
            <th>题型</th>
            <th>术语</th>
            <th>定义</th>
            <th>答错次数</th>
            <th>最近错题日期</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (row) => `
                <tr>
                  <td>${escapeHtml(row.chapter_title)}</td>
                  <td>${escapeHtml(row.section || "未分类")}</td>
                  <td>${escapeHtml(row.term)}</td>
                  <td>${escapeHtml(row.definition)}</td>
                  <td>${row.wrong_count}</td>
                  <td>${escapeHtml(row.last_wrong_date || "-")}</td>
                </tr>
              `
            )
            .join("")}
        </tbody>
      </table>
    `;
  }

  async function refresh() {
    try {
      const [stats, wrongQuestions] = await Promise.all([
        api.fetchStats(),
        api.fetchWrongQuestions(),
      ]);
      renderStatsSummary(stats);
      renderChapterStats(stats.chapter_stats);
      renderWrongQuestions(wrongQuestions);
    } catch (error) {
      elements.summary.className = "stats-summary empty-state";
      elements.summary.textContent = error.message;
    }
  }

  return { refresh };
}
