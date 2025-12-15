const net = require('net');

// Get host and port from command line arguments or use defaults
const args = process.argv.slice(2);
const HOST = args[0] || '127.0.0.1';
const PORT = parseInt(args[1]) || 3000;

console.log(`Connecting to chat server at ${HOST}:${PORT}`);

const client = new net.Socket();
let buffer = ''; // Buffer to accumulate partial messages

client.connect(PORT, HOST, () => {
  console.log('Connected to chat server');
  
  // Handle incoming data from server
  client.on('data', (data) => {
    // Add received data to buffer
    buffer += data.toString();
    
    // Process complete lines
    while (buffer.includes('\n')) {
      const newlineIndex = buffer.indexOf('\n');
      const line = buffer.substring(0, newlineIndex + 1);
      buffer = buffer.substring(newlineIndex + 1);
      process.stdout.write(line);
    }
  });
  
  // Handle connection closing
  client.on('close', () => {
    console.log('Connection closed');
    process.exit(0);
  });
  
  // Handle errors
  client.on('error', (err) => {
    console.error('Client error:', err);
    process.exit(1);
  });
  
  // Read input from terminal and send to server
  process.stdin.on('data', (data) => {
    client.write(data);
  });
});

process.on('SIGINT', () => {
  console.log('\nDisconnecting from server...');
  client.end();
});