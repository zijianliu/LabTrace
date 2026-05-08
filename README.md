# LabTrace - 实验室样本检测与报告管理系统

一个功能完整的实验室样本检测与报告管理系统，支持样本全生命周期管理、检测流程、报告生成、AI 辅助解读和权限控制。

## 功能特性

### 1. 样本管理
- 样本 CRUD 操作（创建、读取、更新、删除）
- 样本字段：样本编号、样本名称、样本类型、送检单位、送检人、接收人、检测项目、样本状态、优先级、接收时间、预计完成时间等
- 样本状态流转：待接收 → 待检测 → 检测中 → 待复核 → 已出报告 → 已归档/已退回
- 支持样本列表、样本详情、新建样本、编辑样本、删除样本

### 2. 筛选和搜索
- 按样本状态、样本类型、优先级筛选
- 按检测项目、送检单位筛选
- 按预计完成时间范围筛选
- 关键词搜索（样本编号、名称、送检单位）
- 分页显示

### 3. 检测流程
- 检测记录录入（检测项目、检测方法、检测结果、检测人员、检测时间、备注）
- 一个样本支持多条检测记录
- 状态流转控制：样本需进入"检测中"状态才能录入检测记录
- 检测完成后可流转到"待复核"状态

### 4. 复核流程
- 复核人员可对检测结果进行通过或退回操作
- 复核通过后，样本状态变为"已出报告"
- 复核退回后，样本状态回到"检测中"，并记录退回原因
- 待复核样本列表独立展示

### 5. 报告管理
- 生成样本检测报告（报告编号、检测结论、检测结果摘要等）
- 报告状态：草稿、待复核、已发布、已作废
- 支持上传 PDF 报告附件
- 文件上传接口校验文件类型和大小
- 报告发布和作废操作

### 6. AI 辅助解读
- 基于检测记录触发 AI 解读
- 解读结果包含：检测结果摘要、异常指标提示、可能原因分析、复检建议、风险等级
- AI 解读结果结构化展示
- 可替换的 AI Provider 架构，当前提供 Mock 实现

### 7. 权限控制
- 三类角色：管理员、检测人员、复核人员
- **管理员**：可查看和管理所有样本、检测记录、报告和用户
- **检测人员**：只能录入和编辑自己负责样本的检测记录
- **复核人员**：可查看待复核样本，并进行复核通过或退回
- 权限控制在后端接口层实现，前端仅控制按钮显示

### 8. 操作日志
- 记录样本的所有操作历史
- 记录状态流转变更
- 记录操作人和操作时间

## 技术架构

### 技术栈
- **前端**：React 18 + TypeScript + Ant Design + Zustand + Axios
- **后端**：Node.js + Express + TypeScript + Prisma ORM
- **数据库**：SQLite
- **认证**：JWT (JSON Web Token)
- **测试**：Jest + Supertest + ts-jest
- **文件上传**：Multer

### 项目结构

```
LabTrace/
├── backend/                    # 后端项目
│   ├── prisma/                 # 数据库模型和种子数据
│   │   ├── schema.prisma       # Prisma 数据模型
│   │   └── seed.ts             # 数据库种子数据
│   ├── src/
│   │   ├── middleware/         # Express 中间件
│   │   │   ├── auth.ts         # 认证中间件
│   │   │   ├── errorHandler.ts # 错误处理中间件
│   │   │   └── validation.ts   # 参数校验中间件
│   │   ├── providers/          # AI Provider
│   │   │   ├── AIProvider.ts   # AI Provider 接口
│   │   │   ├── MockAIProvider.ts # Mock AI 实现
│   │   │   └── index.ts        # Provider 工厂
│   │   ├── routes/             # API 路由
│   │   │   ├── authRoutes.ts   # 认证路由
│   │   │   ├── sampleRoutes.ts # 样本路由
│   │   │   ├── testRecordRoutes.ts # 检测记录路由
│   │   │   ├── reviewRoutes.ts # 复核路由
│   │   │   ├── reportRoutes.ts # 报告路由
│   │   │   └── aiRoutes.ts     # AI 解读路由
│   │   ├── services/           # 业务逻辑层
│   │   │   ├── authService.ts
│   │   │   ├── sampleService.ts
│   │   │   ├── testRecordService.ts
│   │   │   ├── reviewService.ts
│   │   │   ├── reportService.ts
│   │   │   └── aiService.ts
│   │   ├── utils/              # 工具函数
│   │   │   ├── statusFlow.ts   # 状态流转逻辑
│   │   │   └── fileUpload.ts   # 文件上传配置
│   │   ├── types/              # TypeScript 类型定义
│   │   │   ├── index.ts
│   │   │   └── global.d.ts
│   │   └── index.ts            # 应用入口
│   ├── tests/                   # 测试文件
│   │   ├── setup.ts            # 测试环境配置
│   │   ├── sample.test.ts      # 样本 CRUD 测试
│   │   ├── sampleFilter.test.ts # 样本筛选测试
│   │   ├── statusFlow.test.ts  # 状态流转测试
│   │   ├── permission.test.ts  # 权限逻辑测试
│   │   ├── review.test.ts      # 复核逻辑测试
│   │   ├── aiInterpretation.test.ts # AI 解读测试
│   │   └── fileUpload.test.ts  # 文件上传测试
│   ├── package.json
│   ├── tsconfig.json
│   ├── jest.config.js
│   └── .env.example
│
├── frontend/                   # 前端项目
│   ├── src/
│   │   ├── components/         # React 组件
│   │   │   └── Layout.tsx      # 布局组件
│   │   ├── pages/              # 页面组件
│   │   │   ├── Login.tsx       # 登录页
│   │   │   ├── SampleList.tsx  # 样本列表页
│   │   │   ├── SampleDetail.tsx # 样本详情页
│   │   │   ├── SampleForm.tsx  # 样本表单页
│   │   │   └── PendingReviews.tsx # 待复核样本页
│   │   ├── services/           # API 服务
│   │   │   └── api.ts          # Axios 实例和 API 调用
│   │   ├── store/              # 状态管理
│   │   │   └── authStore.ts    # Zustand 认证状态
│   │   ├── types/              # TypeScript 类型
│   │   │   └── index.ts
│   │   ├── App.tsx             # 应用根组件
│   │   ├── main.tsx            # 入口文件
│   │   └── index.css           # 全局样式
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── index.html
│
└── README.md
```

## 本地启动步骤

### 1. 环境准备
- Node.js 18+ (推荐使用 LTS 版本)
- npm 或 yarn

### 2. 克隆项目
```bash
cd /path/to/LabTrace
```

### 3. 后端配置

#### 3.1 安装依赖
```bash
cd backend
npm install
```

#### 3.2 配置环境变量
复制环境变量示例文件：
```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
# 端口
PORT=3001

# JWT 密钥（用于生产环境请设置强密钥）
JWT_SECRET=your-jwt-secret-key

# AI Provider 配置
# AI_PROVIDER=mock  # 使用 Mock AI（默认）
# AI_PROVIDER=openai  # 使用 OpenAI（需配置 API Key）
# OPENAI_API_KEY=sk-xxx
# OPENAI_MODEL=gpt-3.5-turbo

# 文件上传限制（字节，默认 10MB）
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=application/pdf
```

#### 3.3 初始化数据库
```bash
# 生成 Prisma Client
npx prisma generate

# 创建数据库表
npx prisma db push

# 填充种子数据（测试用户和样本数据）
npx prisma db seed
```

#### 3.4 启动后端服务
```bash
# 开发模式（使用 ts-node）
npm run dev

# 或者编译后运行
npm run build
npm start
```

后端服务将在 `http://localhost:3001` 启动。

### 4. 前端配置

#### 4.1 安装依赖
```bash
cd ../frontend
npm install
```

#### 4.2 启动前端服务
```bash
npm run dev
```

前端服务将在 `http://localhost:3000` 启动，API 请求会自动代理到后端 `http://localhost:3001`。

### 5. 访问应用
打开浏览器访问 `http://localhost:3000`

## 数据库初始化

### Prisma 模型
数据库模型定义在 `backend/prisma/schema.prisma` 中，包含以下实体：

- **User**：用户（角色枚举：ADMIN/TESTER/REVIEWER）
- **Sample**：样本（状态、类型、优先级枚举）
- **TestRecord**：检测记录
- **ReviewRecord**：复核记录
- **Report**：报告
- **AIInterpretation**：AI 解读结果
- **OperationLog**：操作日志

### 初始化命令
```bash
cd backend

# 生成 Prisma Client
npx prisma generate

# 执行数据库迁移（创建表结构）
npx prisma db push

# 填充种子数据
npx prisma db seed
```

### 种子数据
种子数据会创建以下测试用户：

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| admin | admin123 | ADMIN | 管理员 |
| tester1 | tester123 | TESTER | 检测人员1 |
| tester2 | tester123 | TESTER | 检测人员2 |
| reviewer1 | reviewer123 | REVIEWER | 复核人员 |

同时会创建一些示例样本数据用于测试。

## 环境变量配置

### 后端环境变量 (.env)

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| PORT | 后端服务端口 | 3001 |
| JWT_SECRET | JWT 签名密钥 | （必填） |
| AI_PROVIDER | AI 服务提供者 | mock |
| OPENAI_API_KEY | OpenAI API Key | （AI_PROVIDER=openai 时必填） |
| OPENAI_MODEL | OpenAI 模型 | gpt-3.5-turbo |
| MAX_FILE_SIZE | 文件上传最大字节数 | 10485760 (10MB) |
| ALLOWED_FILE_TYPES | 允许的文件类型 | application/pdf |

### 前端环境变量
前端使用 Vite，环境变量配置在 `frontend/.env` 中（如果需要）：

```env
VITE_API_BASE_URL=/api
```

## AI Provider 使用说明

### Mock AI Provider（默认）
当前默认使用 Mock AI Provider，基于关键词检测异常。它会：

1. 分析检测结果文本中的关键词（如 "升高"、"降低"、"异常"、"+"、"↑"、"↓" 等）
2. 根据检测项目判断可能的异常类型
3. 生成结构化的解读结果，包括：
   - 检测结果摘要
   - 异常指标提示
   - 可能原因分析
   - 复检建议
   - 风险等级（低/中/高）

### 替换为真实 AI 服务
要使用真实的 AI 服务（如 OpenAI），请：

1. 修改 `backend/.env`：
```env
AI_PROVIDER=openai
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-3.5-turbo
```

2. 创建新的 AI Provider 实现（参考 `src/providers/MockAIProvider.ts`）

### AI Provider 接口
```typescript
interface AIProvider {
  interpret(testRecords: string[]): Promise<AIInterpretationResult>;
}

interface AIInterpretationResult {
  resultSummary: string;
  abnormalIndicators: string;
  possibleCauses: string;
  retestSuggestion: string;
  riskLevel: string;
}
```

## 运行测试

### 后端测试
```bash
cd backend

# 运行所有测试
npm test

# 运行特定测试文件
npm test -- tests/sample.test.ts

# 运行测试并生成覆盖率报告
npm test -- --coverage

# 监听模式运行测试
npm run test:watch
```

### 测试覆盖范围
当前测试覆盖以下场景：

1. **样本 CRUD 测试** (`tests/sample.test.ts`)
   - 创建样本
   - 获取样本列表
   - 获取样本详情
   - 更新样本
   - 删除样本

2. **样本筛选逻辑测试** (`tests/sampleFilter.test.ts`)
   - 按状态筛选
   - 按类型筛选
   - 按优先级筛选
   - 关键词搜索
   - 日期范围筛选
   - 分页功能

3. **状态流转逻辑测试** (`tests/statusFlow.test.ts`)
   - 合法状态转换
   - 非法状态转换拦截
   - 状态流转时的角色权限校验

4. **权限逻辑测试** (`tests/permission.test.ts`)
   - 检测人员不能编辑他人负责的样本
   - 检测人员可以编辑自己负责的样本
   - 管理员可以编辑所有样本

5. **复核逻辑测试** (`tests/review.test.ts`)
   - 复核通过逻辑
   - 复核退回逻辑
   - 复核记录创建
   - 退回原因记录

6. **AI 解读逻辑测试** (`tests/aiInterpretation.test.ts`)
   - AI 解读触发
   - 解读结果保存
   - 结果数据结构验证

7. **文件上传校验测试** (`tests/fileUpload.test.ts`)
   - 正常 PDF 文件上传
   - 错误文件类型拦截
   - 过大文件拦截
   - 零字节文件处理

## Mock 用户登录

系统提供以下测试账号用于登录：

### 管理员账号
- **用户名**: `admin`
- **密码**: `admin123`
- **权限**: 可查看和管理所有样本、检测记录、报告和用户

### 检测人员账号
- **用户名**: `tester1` 或 `tester2`
- **密码**: `tester123`
- **权限**: 
  - 只能查看样本
  - 只能录入和编辑自己负责样本的检测记录
  - 不能进行复核操作

### 复核人员账号
- **用户名**: `reviewer1`
- **密码**: `reviewer123`
- **权限**:
  - 查看待复核样本列表
  - 对检测结果进行复核通过或退回
  - 不能录入检测记录

## API 接口说明

### 认证接口 (`/api/auth`)
- `POST /auth/login` - 用户登录
- `GET /auth/me` - 获取当前用户信息
- `GET /auth/users` - 获取所有用户（管理员）

### 样本接口 (`/api/samples`)
- `GET /samples` - 获取样本列表（支持筛选、分页）
- `GET /samples/:id` - 获取样本详情
- `POST /samples` - 创建样本（管理员）
- `PUT /samples/:id` - 更新样本（管理员）
- `DELETE /samples/:id` - 删除样本（管理员）
- `POST /samples/:id/transition` - 状态流转
- `GET /samples/:id/allowed-transitions` - 获取允许的状态转换
- `GET /samples/:id/logs` - 获取操作日志

### 检测记录接口 (`/api/test-records`)
- `GET /test-records/sample/:sampleId` - 获取样本的检测记录
- `GET /test-records/:id` - 获取检测记录详情
- `POST /test-records` - 创建检测记录
- `PUT /test-records/:id` - 更新检测记录
- `DELETE /test-records/:id` - 删除检测记录

### 复核接口 (`/api/reviews`)
- `GET /reviews/pending` - 获取待复核样本
- `GET /reviews/sample/:sampleId` - 获取样本的复核记录
- `POST /reviews` - 创建复核记录

### 报告接口 (`/api/reports`)
- `GET /reports/sample/:sampleId` - 获取样本的报告
- `GET /reports/:id` - 获取报告详情
- `POST /reports` - 创建报告
- `PUT /reports/:id` - 更新报告
- `POST /reports/:id/publish` - 发布报告
- `POST /reports/:id/cancel` - 作废报告
- `POST /reports/:id/attachment` - 上传报告附件

### AI 接口 (`/api/ai`)
- `POST /ai/interpret` - 触发 AI 解读
- `GET /ai/sample/:sampleId` - 获取样本的 AI 解读历史
- `GET /ai/sample/:sampleId/latest` - 获取样本的最新 AI 解读

## 样本状态流转图

```
┌─────────────────┐
│   待接收         │
│ PENDING_RECEIPT │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    待检测        │
│  PENDING_TEST   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐     ┌─────────────────┐
│    检测中        │────▶│   待复核         │
│    IN_TEST      │     │ PENDING_REVIEW  │
└────────┬────────┘     └────────┬────────┘
         │                       │
         │    复核退回            │    复核通过
         │                       │
         │                       ▼
         │              ┌─────────────────┐
         │              │    已出报告      │
         │              │    REPORTED     │
         │              └────────┬────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐     ┌─────────────────┐
│    已退回        │     │    已归档        │
│   RETURNED      │     │   ARCHIVED      │
└─────────────────┘     └─────────────────┘
```

## 常见问题

### 1. 数据库连接失败
确保已执行 `npx prisma db push` 创建数据库表。SQLite 数据库文件默认位于 `backend/prisma/dev.db`。

### 2. 登录失败
- 检查用户名和密码是否正确（参考 Mock 用户登录部分）
- 检查后端服务是否正常启动
- 检查 `.env` 中的 `JWT_SECRET` 是否配置

### 3. 无法上传文件
- 检查文件类型是否为 PDF
- 检查文件大小是否超过 10MB
- 检查后端 `uploads` 目录权限

### 4. 权限不足
- 确认登录用户的角色
- 权限控制在后端实现，即使前端显示按钮，未授权的请求也会被拦截

## 开发说明

### 后端开发
- 使用 TypeScript 编写
- 遵循 RESTful API 设计规范
- 使用 Prisma 作为 ORM
- 中间件负责认证、参数校验和错误处理
- 服务层处理业务逻辑

### 前端开发
- 使用 React 18 + TypeScript
- 使用 Ant Design 组件库
- 使用 Zustand 进行状态管理
- 使用 Axios 进行 API 调用
- 支持热重载

### 代码规范
- 使用 ESLint 进行代码检查
- 遵循 TypeScript 严格模式
- 统一的错误处理和日志记录

## 后续优化建议

1. **生产环境部署**
   - 使用 PostgreSQL 或 MySQL 替代 SQLite
   - 配置 HTTPS
   - 添加 Rate Limiting
   - 配置 CORS 白名单

2. **安全性增强**
   - 密码强度校验
   - 登录失败次数限制
   - 敏感操作二次确认
   - 操作日志审计

3. **功能扩展**
   - 批量导入样本
   - 数据导出功能
   - 邮件通知
   - 数据看板和统计
   - 样本标签和分类

4. **性能优化**
   - 数据库索引优化
   - API 响应缓存
   - 前端代码分割
   - 图片和文件 CDN 加速

## 许可证

MIT License
