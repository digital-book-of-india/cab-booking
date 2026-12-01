import { io, Socket } from 'socket.io-client';
import { API_CONFIG } from '../constants/config';
import { TokenStorage } from './tokenStorage';
import type { Envelope, ServerEventName } from '../types/rideState.types';

export type SocketEventHandler<T = unknown> = (data: T) => void;

class SocketService {
  private socket: Socket | null = null;
  private isConnecting: boolean = false;
  private seenEventIds: Set<string> = new Set();
  private maxSeenIds: number = 500;
  private currentUserId: string | null = null;
  private listeners: Map<string, Set<SocketEventHandler<any>>> = new Map();

  /**
   * Resolve Socket Server base URL from API config
   */
  private getSocketUrl(): string {
    const apiBase = API_CONFIG.baseURL;
    return apiBase.replace(/\/api\/v1\/?$/, '');
  }

  /**
   * Connect to Socket.IO server with Bearer JWT
   */
  async connect(userId?: string): Promise<Socket | null> {
    if (userId) {
      this.currentUserId = userId;
    }

    if (this.socket?.connected) {
      return this.socket;
    }

    if (this.isConnecting) {
      return null;
    }

    this.isConnecting = true;

    try {
      const token = await TokenStorage.getAccessToken();
      const socketUrl = this.getSocketUrl();

      this.socket = io(socketUrl, {
        auth: { token: token || '' },
        extraHeaders: token ? { Authorization: `Bearer ${token}` } : {},
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 15,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 10000,
      });

      this.setupCoreHandlers();
      return this.socket;
    } catch (err) {
      console.warn('[SocketService] Connect error:', err);
      return null;
    } finally {
      this.isConnecting = false;
    }
  }

  /**
   * Core handlers for token refresh, duplicate dropping, and envelope unpacking
   */
  private setupCoreHandlers(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      // Re-subscribe to user room if needed
      if (this.currentUserId) {
        this.socket?.emit('subscribe', { room: `user:${this.currentUserId}` });
      }
    });

    this.socket.on('disconnect', (reason) => {
      // Disconnected gracefully or due to network
    });

    this.socket.on('connect_error', (error) => {
      // Connection error
    });

    // Automatic token refresh on auth:expired event (Roadmap Section 2, Dev 2)
    this.socket.on('auth:expired', async () => {
      try {
        const refreshToken = await TokenStorage.getRefreshToken();
        if (!refreshToken) {
          this.disconnect();
          return;
        }

        const refreshRes = await fetch(`${API_CONFIG.baseURL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (refreshRes.ok) {
          const body = await refreshRes.json();
          const newAccessToken = body?.data?.accessToken || body?.accessToken;
          if (newAccessToken) {
            await TokenStorage.setAccessToken(newAccessToken);
            this.socket?.emit('auth:refresh', { token: newAccessToken });
          }
        }
      } catch (err) {
        console.warn('[SocketService] Token refresh on auth:expired failed:', err);
      }
    });

    this.socket.on('auth:revoked', async () => {
      await TokenStorage.clearTokens();
      this.disconnect();
    });

    // Catch-all listener to handle envelope parsing & duplicate dropping
    this.socket.onAny((eventName: string, payload: unknown) => {
      this.handleIncomingEvent(eventName, payload);
    });
  }

  /**
   * Event envelope parsing with duplicate dropping (id, type, at, data)
   */
  private handleIncomingEvent(eventName: string, payload: unknown): void {
    let unpackedData = payload;

    // Check if wrapped in standard backend Envelope: { id, type, at, data }
    if (payload && typeof payload === 'object' && 'id' in payload && 'data' in payload) {
      const envelope = payload as { id: string; type?: string; at?: string; data: unknown };

      // Duplicate dropping check
      if (envelope.id) {
        if (this.seenEventIds.has(envelope.id)) {
          // Duplicate event dropped
          return;
        }
        this.seenEventIds.add(envelope.id);
        if (this.seenEventIds.size > this.maxSeenIds) {
          const firstKey = this.seenEventIds.values().next().value;
          if (firstKey) this.seenEventIds.delete(firstKey);
        }
      }

      unpackedData = envelope.data;
    }

    // Dispatch to registered event listeners
    const handlers = this.listeners.get(eventName);
    if (handlers) {
      handlers.forEach((handler) => {
        try {
          handler(unpackedData);
        } catch (err) {
          console.error(`[SocketService] Error executing handler for ${eventName}:`, err);
        }
      });
    }
  }

  /**
   * Subscribe to a socket event
   */
  on<T = unknown>(event: string, handler: SocketEventHandler<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);

    // Return cleanup unsubscribe function
    return () => {
      this.off(event, handler);
    };
  }

  /**
   * Unsubscribe from a socket event
   */
  off<T = unknown>(event: string, handler: SocketEventHandler<T>): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  /**
   * Emit an event to server
   */
  emit(event: string, data?: unknown): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    }
  }

  /**
   * Disconnect the socket
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnecting = false;
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return !!this.socket?.connected;
  }
}

export const socketService = new SocketService();
