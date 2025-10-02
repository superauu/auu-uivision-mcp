# 使用 MCP Inspector 测试

## 安装 MCP Inspector

```bash
npm install -g @modelcontextprotocol/inspector
```

## 运行测试

### 1. 设置环境变量

```bash
export GEMINI_API_KEY="your_actual_gemini_api_key"
export GEMINI_MODEL="gemini-2.0-flash"
```

### 2. 启动 Inspector

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

### 3. 在浏览器中测试

Inspector 会在浏览器中打开，你可以：

1. **查看可用工具**
   - 点击 "Tools" 标签
   - 应该看到 `analyze_ui_screenshot` 工具

2. **测试工具调用**
   - 选择 `analyze_ui_screenshot` 工具
   - 输入测试参数，例如：
   ```json
   {
     "image_url": "https://picsum.photos/800/600",
     "model": "gemini-2.0-flash",
     "prompt": "请分析这个图片的内容"
   }
   ```

3. **查看结果**
   - 检查返回的分析结果
   - 查看是否有错误信息

## 测试用例

### 测试用例 1：本地图片
```json
{
  "image_path": "/path/to/your/screenshot.png",
  "model": "gemini-2.0-flash"
}
```

### 测试用例 2：网络图片
```json
{
  "image_url": "https://example.com/screenshot.jpg",
  "model": "gemini-2.5-pro",
  "prompt": "重点关注 UI 设计和用户体验"
}
```

### 测试用例 3：Base64 图片
```json
{
  "image_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "model": "gemini-2.0-flash"
}
```

## 预期结果

成功的测试应该返回：
```json
{
  "content": [
    {
      "type": "text",
      "text": "JSON格式的UI分析结果"
    }
  ]
}
```
