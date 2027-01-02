import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { AccessJwtPayload } from '../auth/auth.constants';
import { getAppEnv } from '../config/env';

@WebSocketGateway({
  namespace: '/realtime',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket): Promise<void> {
    const token =
      (typeof client.handshake.auth?.token === 'string'
        ? client.handshake.auth.token
        : undefined) ??
      this.extractBearer(client.handshake.headers.authorization);

    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const env = getAppEnv();
      const payload = await this.jwtService.verifyAsync<AccessJwtPayload>(token, {
        secret: env.JWT_ACCESS_SECRET,
      });
      if (payload.type !== 'access' || !payload.tenantId || !payload.branchId) {
        client.disconnect(true);
        return;
      }

      const branchRoom = `tenant:${payload.tenantId}:branch:${payload.branchId}`;
      await client.join(branchRoom);
      client.data.tenantId = payload.tenantId;
      client.data.branchId = payload.branchId;
      client.data.userId = payload.sub;
    } catch {
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    if (client.data?.tenantId) {
      this.logger.debug(
        JSON.stringify({
          event: 'ws_disconnected',
          tenantId: client.data.tenantId,
          branchId: client.data.branchId,
        }),
      );
    }
  }

  private extractBearer(header?: string): string | undefined {
    if (!header) {
      return undefined;
    }
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return undefined;
    }
    return token;
  }
}
