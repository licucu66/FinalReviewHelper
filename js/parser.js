/* ========== .docx 客户端解析引擎 ========== */

const DocxParser = {
  /**
   * 解析 .docx 文件，返回 { chapters, questions, errors }
   * 依赖 mammoth.js (CDN 加载)
   */
  async parse(file) {
    const errors = [];
    try {
      if (typeof mammoth === 'undefined') {
        return { chapters: [], questions: [], errors: ['mammoth.js 未加载，请刷新页面后重试'] };
      }

      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value;

      return this._parseText(text, errors);
    } catch (e) {
      errors.push('文件解析失败: ' + e.message);
      return { chapters: [], questions: [], errors };
    }
  },

  _parseText(text, errors) {
    const chapters = [];
    const questions = [];
    let currentChapterIndex = -1;
    let currentSection = '';

    const lines = text.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // 章节行: 匹配 "第X章"
      const chapterMatch = line.match(/第.+章/);
      if (chapterMatch) {
        chapters.push({ title: line });
        currentChapterIndex = chapters.length - 1;
        continue;
      }

      // 题型行: 匹配 "（一）名词解释" 或 "名词解释" 或 "单元" 等
      const sectionMatch = line.match(/^（([一二三四五六七八九十\d]+)）(.+)/);
      if (sectionMatch) {
        currentSection = '（' + sectionMatch[1] + '）' + sectionMatch[2];
        continue;
      }
      if (/^(名词解释|单元)$/.test(line)) {
        currentSection = line;
        continue;
      }

      // 题目行: 包含 ----
      if (line.includes('----')) {
        if (currentChapterIndex < 0) {
          errors.push('解析警告: 发现题目但未识别到章节 "' + line.substring(0, 20) + '..."');
          continue;
        }

        const idx = line.indexOf('----');
        const term = line.substring(0, idx).trim();
        const definition = line.substring(idx + 4).trim();

        if (!term || !definition) continue;

        questions.push({
          chapterIndex: currentChapterIndex,
          section: currentSection,
          term,
          definition,
        });
        continue;
      }

      // 跨行定义处理: 如果上一行是题目行且当前行不含 ----，合并到上一题
      if (questions.length > 0) {
        questions[questions.length - 1].definition += '\n' + line;
      }
    }

    if (chapters.length === 0) {
      errors.push('未识别到任何章节（需含 "第X章" 标题）');
    }
    if (questions.length === 0) {
      errors.push('未识别到任何题目（需含 "----" 分隔符）');
    }

    return { chapters, questions, errors };
  },
};

window.DocxParser = DocxParser;
