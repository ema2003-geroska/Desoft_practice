import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';

@Injectable({ providedIn: 'root' })
export class SocketService {
  private socket!: Socket;

  connect() {
    if (this.socket) return;

    this.socket = io('http://192.168.1.32:3000', {
      transports: ['websocket']
    });
  }

  joinSession(code: string, participantId: string) {
    this.socket.emit('join_session', {
      code,
      participantId
    });
  }

  on(event: string, callback: (...args: any[]) => void) {
    this.socket.on(event, callback);
  }

  off(event: string) {
    this.socket.off(event);
  }

  emit(event: string, data?: any) {
    this.socket.emit(event, data);
  }

  disconnect() {
    this.socket?.disconnect();
  }
}