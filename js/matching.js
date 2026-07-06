/* ========== 序号匹配练习 ========== */

const Matching = {
  questions: [],
  mapping: [],
  submitted: false,

  init() {
    document.getElementById('btnClear').addEventListener('click', () => this.clear());
    document.getElementById('btnNext').addEventListener('click', () => {
      if (this.submitted) {
        if (App.quiz.limit > 0) {
          App.quiz.offset += App.quiz.limit;
        } else {
          App.quiz.offset += this.questions.length;
        }
        this.loadQuestions(App.quiz);
      }
    });
    document.getElementById('btnSubmit').addEventListener('click', () => this.submit());
  },

  loadQuestions(filter) {
    let pool = QuizStorage.getQuestionsByChapter(filter.chapterId);
    if (filter.mode === 'wrong') {
      pool = pool.filter((q) => q.wrongCount > 0);
    }
    if (filter.section) {
      pool = pool.filter((q) => q.section === filter.section);
    }

    const total = pool.length;
    if (filter.limit > 0) {
      this.questions = pool.slice(filter.offset, filter.offset + filter.limit);
    } else {
      this.questions = pool.slice(filter.offset);
    }

    if (this.questions.length === 0) {
      document.getElementById('quizArea').innerHTML =
        '<div class="empty-state">没有更多题目了</div>';
      document.getElementById('quizInfo').textContent = '';
      return;
    }

    this.submitted = false;
    this.generateMapping();
    this.render();
    this.updateInfo(filter.offset, total);
  },

  generateMapping() {
    // Fisher-Yates 洗牌
    const indices = this.questions.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    // mapping[i] = 右侧序号 i 对应哪道题的 questionId
    this.mapping = indices.map((idx) => this.questions[idx].id);
  },

  getChoiceLabel(i) {
    const n = i + 1;
    return n < 10 ? '0' + n : String(n);
  },

  render() {
    const chapterTitle = this.questions[0]
      ? QuizStorage.getChapters().find((c) => c.id === this.questions[0].chapterId)?.title || ''
      : '';
    const section = this.questions[0]?.section || '';
    document.getElementById('quizInfo').textContent =
      (chapterTitle ? chapterTitle + ' · ' : '') + section;

    const N = this.questions.length;

    const leftHtml = this.questions
      .map(
        (q, i) =>
          '<div class="match-row" id="row-' + q.id + '">' +
          '  <span class="match-num">' + this.getChoiceLabel(i) + '</span>' +
          '  <div class="match-main">' +
          '    <span class="match-term">' + this.escapeHtml(q.term) + '</span>' +
          '  </div>' +
          '  <input type="number" class="match-input" id="input-' + q.id + '" min="1" max="' + N + '" placeholder="?" autocomplete="off">' +
          '</div>'
      )
      .join('');

    const rightHtml = this.mapping
      .map((qId, i) => {
        const q = this.questions.find((x) => x.id === qId);
        return (
          '<div class="match-row match-row-right" id="right-' + i + '">' +
          '  <span class="match-num">' + this.getChoiceLabel(i) + '</span>' +
          '  <div class="match-main">' +
          '    <span class="match-def">' + this.renderFormattedText(q ? q.definition : '') + '</span>' +
          '  </div>' +
          '</div>'
        );
      })
      .join('');

    const quizArea = document.getElementById('quizArea');
    quizArea.innerHTML =
      '<div class="match-container">' +
      '  <div class="match-column match-column-left">' +
      '    <div class="match-column-head"><span>题干</span><strong>' + N + ' 项</strong></div>' +
      '    <div class="match-left">' + leftHtml + '</div>' +
      '  </div>' +
      '  <div class="match-column match-column-right">' +
      '    <div class="match-column-head"><span>定义选项</span><strong>按右侧编号作答</strong></div>' +
      '    <div class="match-list match-list-right">' + rightHtml + '</div>' +
      '  </div>' +
      '</div>' +
      '<div class="quiz-result-bar" id="resultBar" style="display:none"></div>';
  },

  updateInfo(offset, total) {
    document.getElementById('quizRange').textContent =
      '[' + (offset + 1) + '-' + Math.min(offset + this.questions.length, total) + '/' + total + '题]';
  },

  submit() {
    if (this.submitted) return;
    this.submitted = true;

    const answers = this.questions.map((q) => {
      const input = document.getElementById('input-' + q.id);
      const val = input ? parseInt(input.value) : NaN;
      return {
        questionId: q.id,
        userAnswer: isNaN(val) || val < 1 ? -1 : val,
      };
    });

    const result = QuizStorage.submitAnswers(answers, this.mapping);

    // 渲染结果
    result.results.forEach((r) => {
      const row = document.getElementById('row-' + r.questionId);
      const input = document.getElementById('input-' + r.questionId);
      if (!row || !input) return;
      input.disabled = true;
      if (r.correct) {
        row.classList.add('match-correct');
        input.classList.add('input-correct');
      } else {
        row.classList.add('match-wrong');
        input.classList.add('input-wrong');
        const hint = document.createElement('span');
        hint.className = 'match-hint';
        hint.textContent = '正确答案: ' + this.getChoiceLabel(r.correctIndex);
        row.appendChild(hint);
      }
    });

    // 正确率栏
    const bar = document.getElementById('resultBar');
    bar.style.display = 'flex';
    bar.innerHTML =
      '<span>正确: <strong>' + result.correctCount + '</strong> / ' + result.total + '</span>' +
      '<span>正确率: <strong>' + result.accuracy + '%</strong></span>';
  },

  clear() {
    this.questions.forEach((q) => {
      const input = document.getElementById('input-' + q.id);
      if (input) {
        input.value = '';
        input.disabled = false;
        input.classList.remove('input-correct', 'input-wrong');
      }
      const row = document.getElementById('row-' + q.id);
      if (row) {
        row.classList.remove('match-correct', 'match-wrong');
        const hint = row.querySelector('.match-hint');
        if (hint) hint.remove();
      }
    });
    this.submitted = false;
    document.getElementById('resultBar').style.display = 'none';
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  renderFormattedText(text) {
    return this.escapeHtml(text || '').replace(/\n/g, '<br>');
  },
};
