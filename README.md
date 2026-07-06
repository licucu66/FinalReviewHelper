# 计算机网络期末连线题

基于 FastAPI 的本地 Web 题库练习工具，将 `.docx` 格式的题库文件导入后，通过序号匹配连线练习模式进行期末复习训练，支持错题统计与全文搜索。

## 功能

- **题库导入**：上传 `.docx` 题库文件，自动解析章节与题目
- **序号匹配练习**：左右双栏序号连线答题，按章节/题型/题量/模式筛选，提交后自动评分
- **错题统计**：总题数、掌握数、薄弱数统计卡片，各章节正确率横条图，错题明细表
- **浏览搜索**：章节折叠面板浏览所有题目，术语/定义实时模糊搜索

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | FastAPI + Uvicorn |
| 数据库 | SQLite |
| Word 解析 | python-docx |
| 前端 | 原生 HTML5 + CSS3 + JavaScript (ES Module) |

## 一键部署到 Render

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

1. 点击上方按钮，用 GitHub 账号登录 Render
2. 授权访问你的 GitHub 仓库
3. Render 会自动读取 `render.yaml`，无需手动配置
4. 点击 **Apply** 等待部署完成（约 2-3 分钟）
5. 部署完成后会得到一个 `https://xxx.onrender.com` 地址

## 本地运行

```bash
# 安装依赖
pip install -r requirements.txt

# 启动服务
python main.py

# 浏览器打开 http://localhost:8000
```

## 项目结构

```
QiMo/
├── main.py                  # 应用入口
├── requirements.txt         # Python 依赖
├── app/
│   ├── database.py          # 数据库初始化与 CRUD
│   ├── models.py            # Pydantic 数据模型
│   ├── parser.py            # Word 文档解析引擎
│   └── routers/
│       ├── import_router.py # 题库导入 API
│       ├── quiz_router.py   # 出题/提交答案 API
│       └── stats_router.py  # 统计/错题/搜索 API
└── static/
    ├── index.html           # SPA 入口
    ├── css/style.css        # 样式
    └── js/
        ├── api.js           # API 封装
        ├── app.js           # 主控制器
        ├── matching.js      # 练习交互
        ├── browse.js        # 浏览搜索
        └── stats.js         # 统计面板
```
