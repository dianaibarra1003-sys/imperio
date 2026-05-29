import type { Server as SocketIOServer } from 'socket.io';

let io: SocketIOServer | null = null;

export const setSocketIO = (instance: SocketIOServer) => {
  io = instance;
};

export const emitCuadranteEvento = (evento: string, payload: unknown) => {
  io?.emit(evento, payload);
};
