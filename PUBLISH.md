# 📦 发布到 npm.js 指南

## 🎯 准备状态检查

✅ **已完成的工作：**
- [x] 项目构建和测试通过
- [x] package.json 配置完整
- [x] LICENSE 文件已创建
- [x] .npmignore 文件已创建
- [x] README.md 已更新
- [x] 包名可用性已确认 (`auu-uivision-mcp` 可用)

## 🚀 发布步骤

### 1. 登录 npm

如果你还没有 npm 账号，先在 https://www.npmjs.com 注册一个。

然后登录：
```bash
npm adduser
```

或者如果你已经有账号：
```bash
npm login
```

输入你的用户名、密码和邮箱。

### 2. 验证登录状态
```bash
npm whoami
```

应该显示你的 npm 用户名。

### 3. 最终检查
```bash
# 确保项目是最新状态
npm run build

# 运行测试
npm test

# 检查将要发布的文件
npm pack --dry-run
```

### 4. 发布包

#### 方法 1: 直接发布（推荐）
```bash
npm publish
```

#### 方法 2: 先打包再发布
```bash
# 创建包文件
npm pack

# 检查包内容
tar -tf auu-uivision-mcp-1.0.0.tgz

# 发布
npm publish auu-uivision-mcp-1.0.0.tgz
```

### 5. 验证发布

检查包是否成功发布：
```bash
npm view auu-uivision-mcp
```

或者访问 https://www.npmjs.com/package/auu-uivision-mcp

## 🎯 发布后的使用

### 全局安装
```bash
npm install -g auu-uivision-mcp
```

### 直接使用 npx
```bash
npx auu-uivision-mcp
```

### 在项目中使用
```bash
npm install auu-uivision-mcp
```

## 🔧 配置示例

### Claude Desktop 配置
```json
{
  "mcpServers": {
    "uivision-analyzer": {
      "command": "npx",
      "args": ["auu-uivision-mcp"],
      "env": {
        "GEMINI_API_KEY": "your_gemini_api_key_here"
      }
    }
  }
}
```

### Cline (VS Code) 配置
```json
{
  "mcpServers": {
    "uivision-analyzer": {
      "command": "auu-uivision-mcp",
      "env": {
        "GEMINI_API_KEY": "your_gemini_api_key_here"
      }
    }
  }
}
```

## 📋 发布检查清单

在发布前，请确认：

- [ ] 你已登录 npm (`npm whoami` 显示你的用户名)
- [ ] 包名 `auu-uivision-mcp` 确实可用
- [ ] 所有测试都通过
- [ ] `npm run build` 成功
- [ ] README.md 包含完整的安装和使用说明
- [ ] LICENSE 文件存在
- [ .npmignore 文件配置正确（不包含敏感信息）

## ⚠️ 注意事项

1. **API Key 安全**: 确保 `.env` 文件不会被发布（已在 .npmignore 中排除）
2. **版本管理**: 如果更新包，记得在 package.json 中增加版本号
3. **语义化版本**: 遵循 semver 规范（major.minor.patch）
4. **发布权限**: 确保你有权限发布到这个包名

## 🐛 常见问题

### Q: 发布失败显示 403 错误
A: 可能是包名已被占用，或者你没有发布权限。

### Q: 发布失败显示 E404 错误
A: 检查网络连接和 npm registry 配置。

### Q: 如何更新已发布的包？
A: 修改 package.json 中的版本号，然后重新运行 `npm publish`。

### Q: 如何撤销发布的包？
A: 登录 npm 网站，在包管理页面可以撤销（24小时内）或联系 npm 支持。

## 🎉 发布成功后

一旦发布成功，你的包就可以被全世界的开发者使用了！用户可以通过以下方式安装和使用：

```bash
# 全局安装
npm install -g auu-uivision-mcp

# 或直接使用
npx auu-uivision-mcp
```

记得在 GitHub README 或文档中添加 npm 徽章：

```markdown
[![npm version](https://badge.fury.io/js/auu-uivision-mcp.svg)](https://badge.fury.io/js/auu-uivision-mcp)
```

---

**准备好发布了吗？** 运行 `npm login` 开始吧！🚀
