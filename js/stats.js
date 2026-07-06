/* ========== 错题统计 ========== */

const Stats = {
  init() { },

  render() {
    const data = QuizStorage.getStats();
    const wrongList = QuizStorage.getWrongQuestionList();

    document.getElementById('statsContainer').innerHTML =
      this._renderCards(data) +
      this._renderChapterBars(data.chapterStats) +
      this._renderWrongTable(wrongList);
  },

  _renderCards(data) {
    return (
      '<div class="stats-cards">' +
      '  <div class="stat-card">' +
      '    <div class="stat-value">' + data.totalQuestions + '</div>' +
      '    <div class="stat-label">总题数</div>' +
      '  </div>' +
      '  <div class="stat-card stat-mastered">' +
      '    <div class="stat-value">' + data.masteredCount + '</div>' +
      '    <div class="stat-label">已掌握</div>' +
      '  </div>' +
      '  <div class="stat-card stat-weak">' +
      '    <div class="stat-value">' + data.wrongQuestionsCount + '</div>' +
      '    <div class="stat-label">薄弱题</div>' +
      '  </div>' +
      '</div>'
    );
  },

  _renderChapterBars(stats) {
    if (stats.length === 0) return '';
    return (
      '<div class="stats-chapter-section">' +
      '  <h3>各章节正确率</h3>' +
      stats
        .map(
          (s) =>
            '<div class="chapter-bar-row">' +
            '  <span class="chapter-bar-label">' + stats_escape(s.title) + '</span>' +
            '  <div class="chapter-bar-track">' +
            '    <div class="chapter-bar-fill" style="width:' + s.accuracy + '%"></div>' +
            '  </div>' +
            '  <span class="chapter-bar-pct">' + s.accuracy + '%</span>' +
            '</div>'
        )
        .join('') +
      '</div>'
    );
  },

  _renderWrongTable(list) {
    if (list.length === 0) return '<p class="empty-state">没有错题记录</p>';
    return (
      '<div class="stats-table-section">' +
      '  <h3>错题明细 (' + list.length + '道)</h3>' +
      '  <table class="wrong-table">' +
      '    <thead><tr><th>章节</th><th>术语</th><th>定义</th><th>错次</th><th>最近错题日期</th></tr></thead>' +
      '    <tbody>' +
      list
        .map(
          (q) =>
            '<tr>' +
            '  <td>' + stats_escape(q.chapterTitle) + '</td>' +
            '  <td><strong>' + stats_escape(q.term) + '</strong></td>' +
            '  <td>' + stats_escape(q.definition) + '</td>' +
            '  <td>' + q.wrongCount + '</td>' +
            '  <td>' + q.lastWrongDate + '</td>' +
            '</tr>'
        )
        .join('') +
      '    </tbody>' +
      '  </table>' +
      '</div>'
    );
  },
};

function stats_escape(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}
