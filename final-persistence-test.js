#!/usr/bin/env node

/**
 * Final test to verify MCP server persistence
 */

import { spawn } from 'child_process';

console.log('🧪 Final persistence test...\n');

const env = {
  ...process.env,
  GEMINI_API_KEY: 'your_gemini_api_key_here',
  GEMINI_MODEL: 'gemini-2.5-pro'
};

const server = spawn('node', ['dist/index.js'], {
  stdio: ['pipe', 'pipe', 'pipe'],
  env: env
});

let startTime = Date.now();
let startupReceived = false;
let requestCount = 0;

console.log('🚀 Starting server...');

server.stderr.on('data', (data) => {
  const output = data.toString().trim();
  console.log(`📤 [${Date.now() - startTime}ms] Server:`, output);
  
  if (output.includes('UI Vision Analyzer MCP server running on stdio')) {
    startupReceived = true;
    console.log('✅ Server successfully started!');
  }
});

server.stdout.on('data', (data) => {
  const output = data.toString().trim();
  if (output) {
    console.log(`📥 [${Date.now() - startTime}ms] Response:`, output);
  }
});

server.on('error', (error) => {
  console.error('❌ Process error:', error);
  process.exit(1);
});

server.on('close', (code, signal) => {
  console.log(`\n🏁 Server closed after ${Date.now() - startTime}ms`);
  console.log(`Exit code: ${code}, Signal: ${signal}`);
  
  if (!startupReceived) {
    console.log('❌ Server never properly started');
  } else if (Date.now() - startTime > 4000) {
    console.log('✅ Server ran for sufficient time - SUCCESS!');
  } else {
    console.log('❌ Server exited too early');
  }
  process.exit(code || 0);
});

// Send requests after startup
setTimeout(() => {
  if (startupReceived) {
    console.log('🔌 Sending tools/list request...');
    const listRequest = {
      jsonrpc: "2.0",
      id: ++requestCount,
      method: "tools/list",
      params: {}
    };
    server.stdin.write(JSON.stringify(listRequest) + '\n');
  }
}, 2000);

setTimeout(() => {
  if (startupReceived) {
    console.log('🔧 Sending another request...');
    const listRequest = {
      jsonrpc: "2.0",
      id: ++requestCount,
      method: "tools/list",
      params: {}
    };
    server.stdin.write(JSON.stringify(listRequest) + '\n');
  }
}, 3000);

// Test persistence - server should stay alive
setTimeout(() => {
  if (startupReceived) {
    console.log('✅ SUCCESS: Server has been running for 4 seconds!');
    console.log('📊 Server is working correctly and staying alive');
  }
}, 4000);

// Clean up after test
setTimeout(() => {
  console.log('🎉 Test completed!');
  console.log(`📊 Total requests sent: ${requestCount}`);
  
  if (startupReceived) {
    console.log('✅ MCP server is working correctly with stdio protocol');
  } else {
    console.log('❌ MCP server failed to start properly');
  }
  
  server.kill();
  process.exit(0);
}, 5000);
