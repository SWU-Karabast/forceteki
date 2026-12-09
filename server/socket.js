const { logger } = require('./logger');
const EventEmitter = require('events');

class Socket extends EventEmitter {
    constructor(socket) {
        super();

        this.socket = socket;

        // who the socket belongs to is settled by the handshake (`GameServer.authenticateSocketAsync`), and never changes
        this.user = socket.data.user;

        socket.on('error', this.onError.bind(this));
        socket.on('disconnect', this.onDisconnect.bind(this));
    }

    get id() {
        return this.socket.id;
    }

    // Commands

    removeEventsListeners(events) {
        events.forEach((event) => {
            this.socket.removeAllListeners(event);
        });
    }

    registerEvent(event, callback) {
        this.socket.on(event, async (...args) => {
            await this.onSocketEvent(callback, ...args);
        });
    }

    eventContainsListener(event) {
        return this.socket.eventNames().indexOf(event) !== -1;
    }

    send(message, ...args) {
        this.socket.emit(message, ...args);
    }

    disconnect() {
        this.socket.disconnect();
    }

    // Events
    async onSocketEvent(callback, ...args) {
        if (!this.user) {
            return;
        }

        try {
            await callback(this, ...args);
        } catch (err) {
            logger.info('WebSocket Error:', err);
        }
    }

    onDisconnect(reason) {
        this.emit('disconnect', this, reason);
    }

    onError(err) {
        logger.info('Socket.IO error', err, '. Socket ID ', this.socket.id);
    }
}

module.exports = Socket;
