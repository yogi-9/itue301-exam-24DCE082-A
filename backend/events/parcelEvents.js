import { EventEmitter } from 'node:events';

/**
 * App-wide event bus — extends Node's EventEmitter (per exam PDF).
 * Routes emit domain events; listeners react without blocking the response.
 */
export const parcelBus = new EventEmitter();
parcelBus.setMaxListeners(20);
