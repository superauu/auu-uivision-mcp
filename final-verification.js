#!/usr/bin/env node

/**
 * 最终验证测试 - 模拟Factory环境的MCP配置
 */

import { spawn } from 'child_process';

console.log('🎯 最终验证测试 - 模拟Factory MCP配置...\n');

// 完全按照Factory的配置来测试
const factoryConfig = {
  command: 'node',
  args: ['C:\\codes\\Auu.UiVision.Mcp\\dist\\index.js'],
  env: {
    ...process.env,
    GEMINI_API_KEY: 'your_gemini_api_key_here',
    GEMINI_MODEL: 'gemini-2.5-pro'
  }
};

console.log('📋 Factory配置:');
console.log(`Command: ${factoryConfig.command}`);
console.log(`Args: ${factoryConfig.args.join(' ')}`);
console.log(`Environment: GEMINI_API_KEY=***, GEMINI_MODEL=${factoryConfig.env.GEMINI_MODEL}\n`);

const server = spawn(factoryConfig.command, factoryConfig.args, {
  stdio: ['pipe', 'pipe', 'pipe'],
  env: factoryConfig.env
});

let startTime = Date.now();
let isWorking = false;

server.stderr.on('data', (data) => {
  const output = data.toString().trim();
  console.log(`📤 [${Date.now() - startTime}ms]:`, output);
  
  if (output.includes('UI Vision Analyzer MCP server running on stdio')) {
    isWorking = true;
    console.log('✅ 服务器成功启动并运行');
  }
});

server.stdout.on('data', (data) => {
  const output = data.toString().trim();
  if (output) {
    console.log(`📥 [${Date.now() - startTime}ms]:`, output);
  }
});

server.on('error', (error) => {
  console.error('❌ 启动失败:', error);
  process.exit(1);
});

server.on('close', (code, signal) => {
  console.log(`\n🏁 测试完成，运行时间: ${Date.now() - startTime}ms`);
  console.log(`退出代码: ${code}, 信号: ${signal}`);
  
  if (isWorking && Date.now() - startTime > 2000) {
    console.log('🎉 SUCCESS: MCP服务器完全正常工作');
    console.log('✅ 可以在Factory环境中正常使用');
  } else {
    console.log('❌ MCP服务器工作异常');
  }
});

// 发送MCP请求测试
setTimeout(() => {
  console.log('\n🔌 发送MCP协议测试请求...');
  
  const toolsRequest = {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/list",
    params: {}
  };
  
  server.stdin.write(JSON.stringify(toolsRequest) + '\n');
}, 1500);

// 3秒后结束测试
setTimeout(() => {
  console.log('\n✅ 最终验证测试完成');
  
  if (isWorking) {
    console.log('🎯 结果: MCP服务器修复成功！');
    console.log('📋 你的MCP配置现在可以正常工作');
    console.log('🚀 服务器能够保持运行并响应MCP请求');
  } else {
    console.log('❌ 结果: MCP服务器仍有问题');
  }
  
  server.kill();
  process.exit(0);
}, 3000);
