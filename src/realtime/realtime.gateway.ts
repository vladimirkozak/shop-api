import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { IncomingMessage } from 'node:http';
import { WebSocket } from 'ws';

@WebSocketGateway()
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  // соединение -> пользователь
  private readonly userBySocket = new Map<WebSocket, string>();
  // пользователь -> все его соединения
  private readonly socketsByUser = new Map<string, Set<WebSocket>>();

  constructor(private readonly jwt: JwtService) {}

  async handleConnection(client: WebSocket, request: IncomingMessage) {
    const token = new URL(request.url ?? '', 'http://localhost').searchParams.get('token');

    try {
      if (!token) throw new Error('no token');
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
      this.register(client, payload.sub);
    } catch {
      client.close(4401, 'Unauthorized');
    }
  }

  handleDisconnect(client: WebSocket) {
    const userId = this.userBySocket.get(client);
    if (!userId) return;

    this.userBySocket.delete(client);
    const sockets = this.socketsByUser.get(userId);
    sockets?.delete(client);
    if (sockets?.size === 0) this.socketsByUser.delete(userId);
    console.log(`disconnected: ${userId}, online users: ${this.socketsByUser.size}`);
  }

  private register(client: WebSocket, userId: string) {
    this.userBySocket.set(client, userId);
    const sockets = this.socketsByUser.get(userId) ?? new Set();
    sockets.add(client);
    this.socketsByUser.set(userId, sockets);
    console.log(`connected: ${userId}, online users: ${this.socketsByUser.size}`);
  }

  // временное событие для проверки: кто я с точки зрения сервера
  @SubscribeMessage('whoami')
  whoami(@ConnectedSocket() client: WebSocket) {
    return { event: 'whoami', data: { userId: this.userBySocket.get(client) ?? null } };
  }
}
