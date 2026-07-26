# Final Review Agent

面向大学生期末复习场景的多用户 AI 学习 Agent。用户上传课程资料后，系统将课程文件转换为 Markdown 分段，构建面向 RAG/RAPTOR 的知识结构，并提供基于资料的问答、题库练习、AI 批改和错题再练。

在线演示：

[https://foundation-eta-olive.vercel.app](https://foundation-eta-olive.vercel.app)

当前版本已经内置一组中级宏观经济学 PDF 样例，可直接体验课程目录、PDF 预览、引用定位和题库/错题工作台。完整生产模式需要配置 Neon、Resend、Vercel Blob 和服务端加密密钥；DeepSeek 与 Jina Key 由每个登录用户在网页内单独填写。

## 页面预览

### 课程工作台

![课程工作台：左侧 PDF 资料预览，右侧 AI 问答、题库和错题本模式](docs/images/workspace-overview.jpg)

课程工作台采用左右双栏：左侧用于 PDF/PPT/DOCX/Markdown 资料预览和引用分段定位，右侧用于 AI 问答、题库练习、AI 批改与错题再练。

### 课程目录

![课程目录：可滚动选择宏观经济学样例课件](docs/images/course-directory.jpg)

课程目录以弹层方式打开，避免挤占左侧主预览区域；长文件名会换行展示，长列表支持滚动选择。

### 个人 API 设置

![个人 API 设置：每个登录账户单独保存 DeepSeek 与 Jina API Key](docs/images/api-settings.jpg)

每个登录账户单独配置 DeepSeek 与 Jina API Key。服务端只保存加密密文和尾号，AI 问答、RAPTOR、出题和批改都会使用当前用户自己的 Key。

## 功能概览

- 课程工作台：登录后进入课程复习界面，左侧资料预览，右侧学习模式。
- 资料上传：支持 PDF、PPTX、DOCX、Markdown。
- 资料预览：PDF 原件可直接预览；PPTX、DOCX、Markdown 会转换为 Markdown 分段后在主预览区阅读。
- 课程目录：内置样例课件目录，可滚动选择长列表文件。
- 引用定位：AI 回答中的引用可定位到左侧 PDF 页码和对应分段。
- AI 问答：登录用户配置自己的 DeepSeek/Jina Key 后，系统基于检索结果回答。
- AI 题库：支持选择题、简答题、综合题生成和答题入口。
- AI 批改：返回得分、命中知识点、缺失点和改进答案。
- 错题本：保存错题，支持按课程继续再练。

## 技术栈

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Better Auth 邮箱验证码登录
- Resend 邮件验证码
- Neon PostgreSQL + pgvector
- Drizzle ORM
- Vercel Blob private 文件存储
- DeepSeek API 生成摘要、问答、出题和批改
- Jina Embeddings v3 生成 chunk 与 RAPTOR 节点向量
- Vitest + Playwright

## 核心流程

```text
课程资料
  -> PDF/PPTX/DOCX/Markdown 转 Markdown
  -> 清洗文本
  -> 带来源信息切 chunk
  -> Jina Embedding
  -> RAPTOR 聚类与摘要节点
  -> 同时检索原文 chunk 和高层摘要
  -> DeepSeek 基于检索上下文生成回答/题目/批改
```

每个 chunk 会保留：

- 来源文件
- 页码或 PPT 页号
- 标题
- 分段内容
- 所属课程和用户

## 数据模型

核心实体包括：

- User
- Course
- Document
- Chunk
- RAPTORNode
- Conversation
- Question
- Submission
- WrongAnswer

所有业务数据都按用户和课程隔离。

## 当前状态

已完成：

- Next.js 项目骨架
- Better Auth 邮箱验证码登录基础
- Drizzle/Neon 数据模型
- 课程工作台 UI
- 样例 PDF 课程目录
- PDF 原件预览
- PPTX/DOCX/Markdown 转换预览
- Markdown chunk 分段展示
- 样例问答与引用定位
- 题库和错题本基础交互
- Vercel 生产部署

进行中/待完善：

- 上传文件接入 Vercel Blob private 存储
- 后台异步解析流水线
- 真实 RAPTOR 构建工作流
- 生产数据库迁移与数据写入
- 真实 DeepSeek + Jina + Neon 闭环
- 更完整的 E2E 验证

## 本地启动

安装依赖：

```powershell
npm install
```

创建本地环境变量：

```powershell
Copy-Item .env.example .env.local
```

启动开发服务：

```powershell
npm.cmd run dev -- --port 3000
```

打开：

```text
http://localhost:3000
```

## 环境变量

生产环境应配置在 Vercel Environment Variables 中。不要把真实密钥提交到 Git。

```text
DATABASE_URL
BETTER_AUTH_SECRET
BETTER_AUTH_URL
RESEND_API_KEY
EMAIL_FROM
BLOB_READ_WRITE_TOKEN
APP_ENCRYPTION_KEY
```

说明：

- `DATABASE_URL`：Neon PostgreSQL 连接串，例如 `postgresql://...?...sslmode=require`。
- `BETTER_AUTH_SECRET`：至少 32 个字符的随机字符串。
- `BETTER_AUTH_URL`：生产站点 URL，例如 `https://foundation-eta-olive.vercel.app`。
- `RESEND_API_KEY`：Resend 邮件 API key。
- `EMAIL_FROM`：验证码邮件发件人。
- `BLOB_READ_WRITE_TOKEN`：Vercel Blob 读写 token。
- `APP_ENCRYPTION_KEY`：至少 32 个字符，用于加密用户在网页中保存的 DeepSeek/Jina API Key。

DeepSeek 与 Jina 不再作为平台级环境变量填写。用户登录后在工作台右上角 `API 设置` 中保存自己的 Key，服务端只保存加密后的密文和尾号。

## 数据库迁移

生成迁移：

```powershell
npm.cmd run db:generate
```

应用迁移：

```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@HOST/neondb?sslmode=require"
npm.cmd run db:migrate
```

## 常用命令

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run demo:ready
npm.cmd run demo:start
npm.cmd run deploy:smoke -- https://foundation-eta-olive.vercel.app
npm.cmd run db:generate
npm.cmd run db:migrate
```

## 验证记录

近期验证通过：

- Vitest 单元测试
- Playwright 课程工作台 E2E
- ESLint
- Next.js production build
- Vercel production deploy
- 线上 PDF 静态资源访问
- 线上样例问答流式返回

## 安全注意

- 不要提交 `.env.local`。
- 不要在浏览器端暴露 DeepSeek、Jina、Resend、Blob 或数据库密钥。
- Vercel Blob 文件应保持 private。
- 正式模式下，问答、出题和批改必须基于检索上下文，不能让模型脱离课程资料自由编造。
