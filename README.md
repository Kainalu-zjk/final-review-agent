# Final Review Agent

面向大学生期末复习的多用户 AI 学习 Agent。用户上传课程资料后，系统会解析资料、构建 RAPTOR 知识树，并支持基于资料的问答、题库练习、AI 批改和错题再练。

当前交付状态、成品定义和部署收口步骤见 [RELEASE.md](./RELEASE.md)。

## 技术栈

- Next.js App Router + TypeScript + Tailwind + shadcn/ui
- Better Auth 邮箱验证码登录
- Neon PostgreSQL + pgvector + Drizzle
- Vercel Blob private 文件存储
- DeepSeek API 负责摘要、问答、出题、批改
- Jina Embeddings v3 负责 chunk / RAPTOR 节点向量

## 本地启动

1. 安装依赖：

```powershell
npm install
```

2. 创建本地环境变量：

```powershell
Copy-Item .env.example .env.local
```

然后填写 `.env.local`。不要提交 `.env.local` 或任何真实密钥。

3. 运行开发服务：

```powershell
npm.cmd run dev -- --port 3000
```

4. 打开：

```text
http://localhost:3000
```

## 必需环境变量

这些变量必须配置在 Vercel Environment Variables 中：

```text
DATABASE_URL
BETTER_AUTH_SECRET
BETTER_AUTH_URL
RESEND_API_KEY
EMAIL_FROM
DEEPSEEK_API_KEY
JINA_API_KEY
BLOB_READ_WRITE_TOKEN
```

说明：

- `DATABASE_URL`：Neon PostgreSQL 连接串，生产环境应开启 SSL。
- `BETTER_AUTH_SECRET`：至少 32 个字符的随机字符串。
- `BETTER_AUTH_URL`：生产域名，例如 `https://your-app.vercel.app`。
- `RESEND_API_KEY`：Resend API key，通常以 `re_` 开头。
- `EMAIL_FROM`：验证码邮件发件人，例如 `Final Review Agent <auth@example.com>`。
- `DEEPSEEK_API_KEY`：DeepSeek 生成模型 API key。
- `JINA_API_KEY`：Jina Embeddings API key。
- `BLOB_READ_WRITE_TOKEN`：Vercel Blob 读写 token。

## 数据库迁移

生成迁移：

```powershell
npm.cmd run db:generate
```

应用迁移到 Neon：

```powershell
$env:DATABASE_URL="postgresql://USER:PASSWORD@HOST/final_review?sslmode=require"
npm.cmd run db:migrate
```

当前迁移文件位于 `drizzle/`。生产部署前至少应应用到最新迁移。

## 部署到 Vercel

推荐顺序：

1. 在 Vercel 创建或连接项目。
2. 绑定 Neon PostgreSQL 和 Vercel Blob。
3. 在 Vercel Environment Variables 中配置上面列出的全部变量。
4. 在本地或 CI 中执行部署前预检：

```powershell
npm.cmd run deploy:preflight
```

该命令会检查 `.env.local` 是否包含真实的必需变量，然后依次执行单元测试、真实课件解析 smoke、真实课件 RAPTOR smoke、真实课件检索 smoke、lint、生产构建和课程工作台 E2E。

准备最终上线前，再用真实 DeepSeek 和 Jina key 执行一次 AI 连通性检查：

```powershell
npm.cmd run ai:smoke
```

5. 应用数据库迁移：

```powershell
npm.cmd run db:migrate
```

6. 推送代码触发 Vercel 部署，或使用 Vercel CLI：

```powershell
vercel deploy --prod
```

## 部署后 Smoke Test

部署完成后检查：

```powershell
npm.cmd run deploy:smoke -- https://your-app.vercel.app
```

该命令会请求：

```text
GET /api/health
```

预期：

- 环境变量完整：HTTP `200`，响应 `ok: true`。
- 有缺失或格式错误：HTTP `503`，响应会列出失败的变量名，但不会暴露 secret 值。

然后手动验证：

- 邮箱验证码登录可发送邮件。
- 上传入口可选择课程资料。
- 资料解析 API 可返回 Markdown chunk。
- RAPTOR 构建 API 可写入摘要节点。
- AI 问答能返回引用。
- AI 题库能生成题目、提交批改、保存错题。
- 错题本刷新后能读取数据库错题，并支持再练。

## 演示前快速检查

如果本机有课程样例目录：

```text
C:\Users\Administrator\Desktop\2026-中级宏观经济学-全英-pdf
```

演示前可以执行：

```powershell
npm.cmd run demo:ready
```

该命令不需要真实云端 API key，会确认样例 PDF 存在、真实课件可解析、RAPTOR 分层树可构建、叶子 chunk 与高层摘要可同时检索，并打开本地工作台 E2E smoke。

如果要一条命令完成自检并启动本地演示：

```powershell
npm.cmd run demo:start
```

## 常用命令

```powershell
npm.cmd test
npm.cmd run sample:parse
npm.cmd run sample:raptor
npm.cmd run sample:retrieve
npm.cmd run demo:ready
npm.cmd run demo:start
npm.cmd run lint
npm.cmd run build
npm.cmd run test:e2e
npm.cmd run deploy:preflight
npm.cmd run ai:smoke
npm.cmd run deploy:smoke -- https://your-app.vercel.app
npm.cmd run db:generate
npm.cmd run db:migrate
```

## 注意事项

- 不要把任何 API key 写入代码或提交到 Git。
- 不要在浏览器端使用 `NEXT_PUBLIC_` 暴露 DeepSeek、Jina、Resend、Blob 或数据库密钥。
- Vercel Blob 文件应保持 private。
- 问答、出题和批改必须基于检索上下文，不能让模型脱离资料自由编造。
