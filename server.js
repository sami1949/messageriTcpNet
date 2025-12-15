const net = require('net');
const clients = new Map();
let buffer = new Map(); // Buffer to accumulate partial messages

const server = net.createServer((socket) => {
  console.log('Client connected:', socket.remoteAddress + ':' + socket.remotePort);
  
  // Assign a unique ID to the client
  const clientId = `${socket.remoteAddress}:${socket.remotePort}`;
  clients.set(socket, { id: clientId, username: null });
  buffer.set(socket, ''); // Initialize buffer for this client
  
  // Send welcome message
  socket.write('Welcome to the chat server!\n');
  socket.write('Please enter your username: ');
  
  // Handle incoming data from client
  socket.on('data', (data) => {
    // Convert data to string and add to buffer
    const dataStr = data.toString();
    let currentBuffer = buffer.get(socket) + dataStr;
    
    // Process complete lines (ending with \n)
    while (currentBuffer.includes('\n')) {
      const newlineIndex = currentBuffer.indexOf('\n');
      const message = currentBuffer.substring(0, newlineIndex).trim();
      currentBuffer = currentBuffer.substring(newlineIndex + 1);
      
      if (message.length > 0) {
        // Check if user has set a username
        if (!clients.get(socket).username) {
          // Set username
          clients.get(socket).username = message;
          socket.write(`Hello ${message}! You can start chatting now.\n`);
          
          // Notify other users
          broadcast(`${message} joined the chat!\n`, socket);
        } else {
          // Broadcast message to all other clients
          const username = clients.get(socket).username;
          broadcast(`${username}: ${message}\n`, socket);
        }
      }
    }
    
    // Save remaining buffer
    buffer.set(socket, currentBuffer);
  });
  
  // Handle client disconnection
  socket.on('end', () => {
    const client = clients.get(socket);
    if (client && client.username) {
      broadcast(`${client.username} left the chat.\n`, null);
    }
    clients.delete(socket);
    buffer.delete(socket);
    console.log('Client disconnected:', clientId);
  });
  
  // Handle errors
  socket.on('error', (err) => {
    console.error('Socket error:', err);
    clients.delete(socket);
    buffer.delete(socket);
  });
});

// Broadcast message to all clients except the sender
function broadcast(message, sender) {
  for (const [clientSocket, clientInfo] of clients) {
    if (clientSocket !== sender && clientInfo.username) {
      try {
        clientSocket.write(message);
      } catch (err) {
        console.error('Error sending message to client:', err);
        clients.delete(clientSocket);
        buffer.delete(clientSocket);
      }
    }
  }
}

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Chat server listening on all interfaces on port ${PORT}`);
});