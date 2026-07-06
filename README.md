# 期末复习助手

基于纯静态网页的题库练习工具，上传 `.docx` 题库文件后，通过序号匹配连线练习模式进行期末复习训练，支持错题统计与全文搜索。所有数据存储在浏览器本地（localStorage），无需后端服务。

## 功能

- **题库导入**：上传 `.docx` 题库文件，浏览器端自动解析章节与题目
- **序号匹配练习**：左右双栏序号连线答题，按章节/题型/题量/模式筛选，提交后自动评分
- **错题统计**：总题数、掌握数、薄弱数统计卡片，各章节正确率横条图，错题明细表
- **浏览搜索**：章节折叠面板浏览所有题目，术语/定义实时模糊搜索

## 技术栈

| 层级 | 技术 |
|------|------|
| 文档解析 | mammoth.js（客户端 .docx → 文本） |
| 数据存储 | localStorage |
| 前端 | 原生 HTML5 + CSS3 + JavaScript |

## 本地使用

直接在浏览器中打开 `index.html`，或通过任意静态文件服务器：

```bash
# Python
python -m http.server 8000

# Node.js
npx serve .
```

## 项目结构

```
├── index.html        # 单页应用入口
├── .nojekyll         # GitHub Pages 配置
├── css/
│   └── style.css     # 样式
└── js/
    ├── storage.js    # 本地存储与 CRUD
    ├── parser.js     # .docx 客户端解析
    ├── app.js        # 主控制器 + Tab 切换
    ├── matching.js   # 连线练习交互
    ├── stats.js      # 统计面板
    └── browse.js     # 浏览搜索
```
