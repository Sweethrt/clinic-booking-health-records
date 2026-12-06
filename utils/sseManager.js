// utils/sseManager.js
// Manages Server-Sent Events (SSE) connections.
// Keeps a list of active response objects and allows broadcasting.

let clients = [];

function addClient(req, res) {
  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); // Flush the headers to establish the connection

  // Send a heartbeat every 30 seconds to keep the connection alive
  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 30000);

  // Clean up when the client disconnects
  req.on('close', () => {
    clearInterval(heartbeat);
    clients = clients.filter(c => c.id !== res.id);
  });

  const clientId = Date.now();
  res.id = clientId;
  clients.push(res);
}

function broadcast(event, data) {
  clients.forEach(client => {
    client.write(`event: ${event}\n`);
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
}

module.exports = { addClient, broadcast };
