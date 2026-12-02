import fs from 'node:fs/promises';

// Companion 5.0.6 tRPC protocol, checked against the installed source maps.
export class CompanionRpc {
  constructor(url = 'ws://127.0.0.1:7001/trpc') {
    this.socket = new WebSocket(url);
    this.nextId = 1;
    this.requests = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
    this.socket.addEventListener('message', ({ data }) => {
      if (data === 'PING') { this.socket.send('PONG'); return; }
      const message = JSON.parse(data);
      for (const item of Array.isArray(message) ? message : [message]) {
        const request = this.requests.get(item.id);
        if (!request) continue;
        if (item.error) request.reject(new Error(JSON.stringify(item.error)));
        else if (item.result?.type === 'data') request.resolve(item.result.data);
        else continue;
        clearTimeout(request.timer);
        this.requests.delete(item.id);
        if (request.method === 'subscription') this.socket.send(JSON.stringify({ id: item.id, method: 'subscription.stop' }));
      }
    });
  }
  async call(path, method = 'query', input) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.requests.delete(id); reject(new Error(`Timeout: ${path}`)); }, 15000);
      this.requests.set(id, { resolve, reject, timer, method });
      this.socket.send(JSON.stringify({ id, method, params: { path, input } }));
    });
  }
  close() { this.socket.close(); }
}

if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  const [path, method = 'query', inputFile, outputFile] = process.argv.slice(2);
  const rpc = new CompanionRpc();
  try {
    const result = await rpc.call(path, method, inputFile ? JSON.parse(await fs.readFile(inputFile, 'utf8')) : undefined);
    const json = JSON.stringify(result, null, 2);
    if (outputFile) await fs.writeFile(outputFile, json, { flag: 'wx' });
    else console.log(json);
  } finally { rpc.close(); }
}
