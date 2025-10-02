# UI Vision Analyzer - 使用示例

本文档提供了 UI Vision Analyzer MCP 服务器的详细使用示例。

## 基本配置

### 1. 环境变量设置

创建 `.env` 文件：

```env
# 必需：Google Gemini API 密钥
GEMINI_API_KEY=your_actual_gemini_api_key

# 可选：设置默认模型（默认：gemini-2.0-flash）
GEMINI_MODEL=gemini-2.5-pro

# 可选：最大图片大小（默认：10MB）
MAX_IMAGE_SIZE=20971520

# 可选：支持的图片格式
SUPPORTED_FORMATS=png,jpg,jpeg,gif,webp,bmp
```

### 2. MCP 客户端配置

#### Claude Desktop 配置

```json
{
  "mcpServers": {
    "uivision-analyzer": {
      "command": "auu-uivision-mcp",
      "env": {
        "GEMINI_API_KEY": "your_api_key_here",
        "GEMINI_MODEL": "gemini-2.5-pro"
      }
    }
  }
}
```

#### Cline (VS Code) 配置

```json
{
  "mcpServers": {
    "uivision-analyzer": {
      "command": "npx",
      "args": ["auu-uivision-mcp"],
      "env": {
        "GEMINI_API_KEY": "your_api_key_here",
        "GEMINI_MODEL": "gemini-2.5-pro"
      }
    }
  }
}
```

## 使用示例

### 示例 1：分析本地截图文件

```javascript
{
  "tool": "analyze_ui_screenshot",
  "arguments": {
    "image_path": "/path/to/your/screenshot.png",
    "model": "gemini-2.5-pro"
  }
}
```

**预期输出：**
```json
{
  "description": "这是一个现代的登录界面，包含用户名和密码输入字段，以及社交登录选项。",
  "elements": [
    {
      "type": "input",
      "description": "用户名输入框",
      "position": { "x": 100, "y": 200, "width": 300, "height": 40 },
      "text": "用户名或邮箱",
      "interactive": true
    },
    {
      "type": "button",
      "description": "登录按钮",
      "position": { "x": 100, "y": 300, "width": 300, "height": 50 },
      "text": "登录",
      "interactive": true
    }
  ],
  "layout": {
    "structure": "垂直居中布局",
    "organization": "表单元素垂直排列，有清晰的视觉层次",
    "responsiveness": "响应式设计，适配不同屏幕尺寸",
    "visualHierarchy": "清晰的标题、输入框和按钮层次结构"
  },
  "functionality": [
    "用户认证登录",
    "社交登录集成",
    "表单验证"
  ],
  "accessibility": {
    "colorContrast": "良好的对比度，文字清晰可读",
    "textReadability": "字体大小适中，易于阅读",
    "navigationClarity": "键盘导航友好，逻辑顺序清晰",
    "altTextStatus": "图片包含描述性替代文本"
  }
}
```

### 示例 2：分析在线图片

```javascript
{
  "tool": "analyze_ui_screenshot",
  "arguments": {
    "image_url": "https://example.com/dashboard-screenshot.jpg",
    "model": "gemini-2.0-flash",
    "prompt": "重点关注数据可视化组件和图表分析"
  }
}
```

### 示例 3：分析 Base64 编码的图片

```javascript
{
  "tool": "analyze_ui_screenshot",
  "arguments": {
    "image_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
    "model": "gemini-1.5-pro",
    "prompt": "分析这个移动应用界面的用户体验设计"
  }
}
```

### 示例 4：自定义分析提示

```javascript
{
  "tool": "analyze_ui_screenshot",
  "arguments": {
    "image_path": "/path/to/ecommerce-app.png",
    "model": "gemini-2.5-pro",
    "prompt": "请详细分析这个电商应用的购物流程，包括：1) 商品展示方式 2) 购物车功能 3) 结账流程 4) 支付选项 5) 用户体验优化建议"
  }
}
```

## 模型选择指南

### gemini-2.5-pro（推荐）
- **用途**: 高质量分析，需要深度理解 UI 设计和用户体验
- **优势**: 最先进的推理能力，详细准确的分析
- **适用场景**: 复杂界面分析、用户体验评估、设计审查

```javascript
{
  "tool": "analyze_ui_screenshot",
  "arguments": {
    "image_path": "/path/to/complex-dashboard.png",
    "model": "gemini-2.5-pro"
  }
}
```

### gemini-2.0-flash（默认）
- **用途**: 快速分析，日常 UI 检查
- **优势**: 响应速度快，成本效益高
- **适用场景**: 常规 UI 分析、快速验证、批量处理

```javascript
{
  "tool": "analyze_ui_screenshot",
  "arguments": {
    "image_path": "/path/to/simple-form.png",
    "model": "gemini-2.0-flash"
  }
}
```

### gemini-1.5-pro
- **用途**: 平衡质量和速度
- **优势**: 成熟稳定，质量可靠
- **适用场景**: 生产环境、稳定性要求高的场景

### gemini-1.5-flash
- **用途**: 快速批量处理
- **优势**: 速度快，适合大量图片处理
- **适用场景**: 批量 UI 检查、初步筛选

## 高级用法

### 1. 批量分析

通过编程方式批量分析多个截图：

```javascript
const screenshots = [
  "/path/to/screen1.png",
  "/path/to/screen2.png", 
  "/path/to/screen3.png"
];

for (const screenshot of screenshots) {
  const result = await analyze_ui_screenshot({
    image_path: screenshot,
    model: "gemini-2.5-pro",
    prompt: "分析这个界面的可用性和设计一致性"
  });
  console.log(`Analysis for ${screenshot}:`, result);
}
```

### 2. 针对性分析

根据不同需求使用不同的提示：

#### 可访问性分析
```javascript
{
  "tool": "analyze_ui_screenshot",
  "arguments": {
    "image_path": "/path/to/app.png",
    "prompt": "专门分析可访问性问题：颜色对比度、字体大小、键盘导航、屏幕阅读器支持"
  }
}
```

#### 设计系统一致性
```javascript
{
  "tool": "analyze_ui_screenshot", 
  "arguments": {
    "image_path": "/path/to/app.png",
    "prompt": "检查设计系统一致性：颜色使用、字体规范、间距标准、组件样式"
  }
}
```

#### 用户体验流程
```javascript
{
  "tool": "analyze_ui_screenshot",
  "arguments": {
    "image_path": "/path/to/app.png", 
    "prompt": "分析用户操作流程：任务完成路径、交互反馈、错误处理、引导提示"
  }
}
```

## 错误处理

### 常见错误及解决方案

1. **API 密钥错误**
```
错误: GEMINI_API_KEY environment variable is required
解决: 设置正确的 GEMINI_API_KEY 环境变量
```

2. **图片格式不支持**
```
错误: Unsupported image format: xyz
解决: 使用支持的格式：PNG, JPEG, GIF, WebP, BMP
```

3. **图片大小超限**
```
错误: Image size exceeds maximum allowed size
解决: 压缩图片或增加 MAX_IMAGE_SIZE 限制
```

4. **模型不可用**
```
错误: Failed to connect to Gemini API
解决: 检查模型名称是否正确，API 是否有权限访问该模型
```

## 性能优化建议

1. **选择合适的模型**
   - 简单界面使用 `gemini-2.0-flash`
   - 复杂分析使用 `gemini-2.5-pro`
   - 批量处理使用 `gemini-1.5-flash`

2. **优化图片大小**
   - 适当压缩图片，保持清晰度的同时减少文件大小
   - 设置合理的 `MAX_IMAGE_SIZE` 限制

3. **缓存结果**
   - 对相同图片的分析结果进行缓存
   - 避免重复分析相同的 UI

4. **批量处理**
   - 合理安排批量分析任务，避免 API 限制

## 集成示例

### 与 CI/CD 集成

```bash
#!/bin/bash
# 在 CI/CD 流水线中使用

export GEMINI_API_KEY=$GEMINI_API_KEY
export GEMINI_MODEL=gemini-2.0-flash

# 分析截图
echo '{"tool": "analyze_ui_screenshot", "arguments": {"image_path": "screenshot.png"}}' | auu-uivision-mcp
```

### 与自动化测试集成

```javascript
// 在自动化测试中使用
const testUIAnalysis = async (screenshotPath) => {
  const analysis = await analyze_ui_screenshot({
    image_path: screenshotPath,
    model: "gemini-2.5-pro",
    prompt: "检查是否有任何 UI 错误或显示问题"
  });
  
  // 将分析结果用于测试报告
  return analysis;
};
```
