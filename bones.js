import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROOM } from './layouts.js';
import { useRoom } from './geom.js';
import { V } from './scene.js';
import { rng } from './textures.js';

export const KINDS = {
  cold: { name: 'Cold water', color: '#2f7fd0', r: 0.009 },
  hot: { name: 'Hot water', color: '#d43c2c', r: 0.009 },
  warm: { name: 'Mixed water to the shower', color: '#ee8f1f', r: 0.009 },
  drain: { name: 'Drains', color: '#6f7477', r: 0.025 },
  air: { name: 'Ventilation', color: '#c3c9cc', r: 0.05 },
  power: { name: 'Power, 230 V', color: '#f4c81f', r: 0.009 },
  low: { name: 'Low voltage: LED lights, shower mirror', color: '#3fae62', r: 0.007 },
};

export const WALLS = {
  back: { label: 'Shaft wall' }, right: { label: 'Bedroom wall' }, left: { label: 'Wide hallway wall' }, front: { label: 'Narrow hallway wall' },
  wc: { label: 'Toilet room and shaft' }, bedroom: { label: 'Bedroom side' },
};
const FACES = {
  model: { at: [1.0, 1.0, 1.4], from: [-1.3, 1.1, -0.22], len: 3.9, high: 4.2 },
  back: { at: [1, 1.28, 1.8], from: [0, 0.045, -1], len: 2.3 }, right: { at: [2, 1.28, 0.9], from: [-1, 0.045, 0], len: 2.1 },
  left: { at: [0, 1.28, 0.9], from: [1, 0.045, 0], len: 2.1 }, front: { at: [1, 1.28, 0], from: [0, 0.045, 1], len: 2.3 },
  wc: { at: [1, 1.28, 1.92], from: [0, 0.045, 1], len: 2.4 }, bedroom: { at: [2.12, 1.28, 1.47], from: [1, 0.045, 0], len: 3.1 },
};

const UP = { cold: 2.56, hot: 2.61, warm: 2.66, low: 2.66, power: 2.71 };

const RUNS = [
  ['cold', ['right', 'bedroom'], [[2.22, 0.10, 1.19], [2.42, 0.10, 1.19], [2.42, 0.10, 1.68], [2.32, 0.10, 1.68], [2.32, 1.50, 1.68], [2.32, 1.50, 1.74], [1.95, 1.50, 1.74], [1.95, UP.cold, 1.74], [1.95, UP.cold, 0.875], [1.45, UP.cold, 0.875], [1.45, 1.17, 0.875]]],
  ['hot', ['right', 'bedroom'], [[2.22, 0.24, 1.59], [2.42, 0.24, 1.59], [2.42, 0.24, 1.10], [2.32, 0.24, 1.10], [2.32, 1.60, 1.10], [2.32, 1.60, 1.70], [1.90, 1.60, 1.70], [1.90, UP.hot, 1.70], [1.90, UP.hot, 0.835], [1.55, UP.hot, 0.835], [1.55, 1.17, 0.835]]],
  ['cold', ['right'], [[1.95, UP.cold, 0.875], [1.95, UP.cold, 0.60], [1.95, 1.0, 0.60], [1.91, 1.0, 0.56]]],
  ['cold', ['right'], [[1.95, 1.0, 0.60], [1.95, 0.50, 0.60], [1.95, 0.50, 0.54], [1.80, 0.50, 0.54]]],
  ['cold', ['left'], [[1.45, UP.cold, 0.875], [0.03, UP.cold, 0.875], [0.03, UP.cold, 0.45], [0.03, 0.56, 0.45], [0.07, 0.56, 0.45]]],
  ['hot', ['left'], [[1.55, UP.hot, 0.835], [0.03, UP.hot, 0.835], [0.03, UP.hot, 0.35], [0.03, 0.56, 0.35], [0.07, 0.56, 0.35]]],
  ['cold', ['bedroom'], [[2.32, 0.52, 1.68], [2.15, 0.52, 1.74], [2.15, 0.52, 2.20], [2.19, 0.52, 2.20]]],
  ['cold', ['wc'], [[1.95, UP.cold, 1.70], [0.35, UP.cold, 1.70], [0.35, UP.cold, 1.935], [0.35, 0.62, 1.935], [0.35, 0.62, 1.98]]],
  ['cold', ['wc'], [[0.35, 0.75, 1.935], [1.17, 0.75, 1.935], [1.17, 0.75, 2.13]]],
  ['warm', ['back'], [[1.44, 1.13, 0.855], [1.38, 1.13, 0.855], [1.38, UP.warm, 0.855], [1.38, UP.warm, 1.20], [0.5, UP.warm, 1.20], [0.5, UP.warm, 1.27], [0.5, 2.5, 1.27]]],
  ['warm', ['back'], [[1.56, 1.13, 0.855], [1.62, 1.13, 0.855], [1.62, UP.warm, 0.855], [1.62, UP.warm, 1.27], [1.3, UP.warm, 1.27], [1.3, 2.5, 1.27]]],
  ['warm', [], [[1.44, 1.06, 0.86], [1.34, 1.06, 0.86], [1.34, 1.65, 0.86], [1.34, 1.65, 0.93]]],
  ['drain', ['right', 'back', 'wc'], [[1.80, 0.23, 0.40], [1.90, 0.23, 0.40], [1.90, 0.205, 1.99], [1.46, 0.195, 1.99]], 0.055],
  ['drain', ['left', 'back', 'wc'], [[0.10, 0.50, 0.40], [0.035, 0.50, 0.40], [0.035, 0.225, 0.40], [0.045, 0.205, 1.755], [1.42, 0.178, 1.755], [1.42, 0.17, 2.0]]],
  ['drain', ['back', 'wc'], [[1.34, -0.03, 1.65], [1.34, -0.075, 1.65], [1.47, -0.078, 1.65], [1.47, -0.085, 2.0]]],
  ['drain', ['wc'], [[1.05, 0.20, 2.37], [1.45, 0.19, 2.37], [1.45, 0.18, 2.04]], 0.055],
  ['drain', ['wc'], [[0.35, 0.50, 2.02], [0.35, 0.50, 1.96], [0.35, 0.27, 1.96], [1.08, 0.25, 1.96], [1.08, 0.23, 2.36]], 0.02],
  ['drain', ['bedroom', 'wc'], [[2.19, 0.36, 2.30], [1.80, 0.34, 2.34], [1.45, 0.33, 2.34], [1.45, 0.32, 2.04]], 0.02],
  ['air', ['back', 'wc'], [[1.63, 2.28, 1.79], [1.63, 2.28, 1.95], [1.63, 2.28, 2.12]], 0.045],
  ['power', ['front'], [[1.25, UP.power, -0.55], [1.25, UP.power, 0.30]]],
  ['power', ['front'], [[1.25, UP.power, 0.30], [1.32, UP.power, 0.30], [1.32, UP.power, 0.015], [1.32, 1.04, 0.015]]],   // the light switch: smart lights always keep their power, so nothing is switched on the hallway side
  ['power', ['front'], [[1.25, UP.power, 0.30], [1.55, UP.power, 0.30], [1.55, UP.power, 0.015], [1.55, 1.16, 0.015]]],
  ['power', [], [[1.25, UP.power, 0.30], [1.25, UP.power, 0.40], [0.42, UP.power, 0.40], [0.42, 2.56, 0.40]]],
  ['power', [], [[1.25, UP.power, 0.30], [1.25, UP.power, 0.40], [1.53, UP.power, 0.40], [1.53, 2.56, 0.40]]],
  ['power', ['front'], [[1.25, UP.power, 0.30], [0.15, UP.power, 0.30], [0.15, UP.power, 0.015], [0.15, 1.04, 0.015]]],
  ['power', ['left'], [[1.25, UP.power, 0.30], [0.60, UP.power, 0.30], [0.60, UP.power, 0.40], [0.015, UP.power, 0.40], [0.015, 1.65, 0.40]]],
  ['power', ['right'], [[1.25, UP.power, 0.30], [1.97, UP.power, 0.30], [1.97, UP.power, 0.10], [1.97, 0.48, 0.10], [1.97, 0.48, 0.23]]],
  ['power', ['right'], [[1.97, 1.205, 0.10], [1.97, 1.205, 0.045], [1.92, 1.205, 0.045]]],   // USB-C port for the speaker, off the cable to the toilet seat
  ['power', ['right'], [[1.25, UP.power, 0.30], [1.70, UP.power, 0.30], [1.70, UP.power, 0.56]]],
  ['power', ['back'], [[1.70, UP.power, 0.30], [1.76, UP.power, 0.30], [1.76, UP.power, 1.78], [1.76, 2.28, 1.78], [1.69, 2.28, 1.78]]],
  ['power', ['wc'], [[-0.45, UP.power, 2.37], [0.60, UP.power, 2.37], [0.60, 2.56, 2.37]]],
  ['power', ['wc'], [[-0.135, UP.power, 2.37], [-0.135, UP.power, 1.86], [-0.135, 1.10, 1.86]]],
  ['power', ['wc'], [[0.60, UP.power, 2.37], [0.60, UP.power, 2.02], [1.215, UP.power, 2.02], [1.215, 1.255, 2.02]]],
  ['low', ['wc'], [[0.80, UP.low, 2.37], [1.215, UP.low, 2.37], [1.215, 1.40, 2.37]]],   // lights under the shelves above the small toilet
  ['low', ['back'], [[1.70, UP.low, 0.62], [1.70, UP.low, 1.76], [1.62, UP.low, 1.76], [1.62, 2.52, 1.76], [0.10, 2.52, 1.76]]],
  ['low', ['right'], [[1.70, UP.low, 0.62], [1.98, UP.low, 0.62], [1.98, UP.low, 0.72], [1.98, 1.50, 0.72], [1.92, 1.50, 0.72]]],
  ['low', ['left'], [[1.70, UP.low, 0.62], [0.015, UP.low, 0.62], [0.015, 0.24, 0.62], [0.05, 0.24, 0.62]]],
  ['low', ['left'], [[0.015, UP.low, 0.62], [0.015, UP.low, 1.35], [0.015, 1.65, 1.35]]],
];

const LABELS = [
  ['Metal pipe, 20 cm: probably ventilation, check before cutting', [1.63, 1.45, 2.06], ['back'], 'air'],
  ['Metal pipe, 20 cm: probably ventilation, check before cutting', [1.63, 1.45, 2.26], ['wc'], 'air', true],
  ['Grey pipe: probably the main drain, check first', [1.45, 0.62, 1.96], ['back'], 'drain'],
  ['Grey pipe: probably the main drain, check first', [1.45, 1.15, 2.08], ['wc'], 'drain', true],
  ['New toilet drain, 11 cm', [1.90, 0.22, 0.95], ['right'], 'drain', true],
  ['New toilet drain, 11 cm', [1.68, 0.20, 1.99], ['back', 'wc'], 'drain'],
  ['Sink drain, 5 cm', [0.045, 0.21, 1.2], ['left'], 'drain', true],
  ['Sink drain, 5 cm', [0.75, 0.19, 1.755], ['back'], 'drain'],
  ['Shower drain, under the floor', [0.45, 0, 1.65], ['back'], 'drain', true],
  ['Hole that is already there, water comes in here', [2.0, 1.55, 1.72], ['right'], 'cold', true],
  ['Water to the shower control', [1.45, 2.56, 0.875], ['right'], 'cold'],
  ['Shower control, 1.10 m high', [1.5, 1.10, 0.90], [], 'warm', true],
  ['Rain head', [0.5, 2.5, 1.27], ['back'], 'warm', true],
  ['Rain head', [1.3, 2.5, 1.27], ['back'], 'warm'],
  ['Hidden water tank', [1.86, 0.86, 0.40], ['right'], 'cold', true],
  ['Water for the toilet seat', [1.80, 0.50, 0.54], ['right'], 'cold'],
  ['Power for the toilet seat', [1.95, 0.48, 0.24], ['right'], 'power'],
  ['Extractor, straight into the metal pipe', [1.63, 2.28, 1.78], ['back'], 'air', true],
  ['Extractor pipe', [1.63, 2.28, 1.96], ['wc'], 'air'],
  ['LED lights in the shelves', [1.92, 1.50, 0.72], ['right'], 'low'],
  ['Transformer for the LED lights and the shower mirror', [1.70, 2.68, 0.62], ['right'], 'low'],
  ['Hot water to the sink', [0.03, 0.95, 0.35], ['left'], 'hot'],
  ['Cold water to the sink', [0.03, 0.75, 0.45], ['left'], 'cold'],
  ['Two sockets, 1 m high', [0.11, 1.0, 0.02], ['front'], 'power', true],
  ['Heated mirror above the sink', [0.034, 1.95, 0.52], ['left'], 'power', true],
  ['Shaving mirror with light and heating, 24 V', [0.034, 1.70, 1.43], ['left'], 'low', true],
  ['Light under the sink', [0.05, 0.24, 0.62], ['left'], 'low'],
  ['LED strip along the ceiling', [0.4, 2.52, 1.76], ['back'], 'low'],
  ['Power comes in from the hallway', [1.25, 2.71, -0.2], ['front'], 'power', true],
  ['Junction box, above the ceiling', [1.25, 2.71, 0.30], ['front'], 'power'],
  ['Switch for the smart lights, 1 m high', [1.32, 1.0, 0.02], ['front'], 'power', true],
  ['Power for the towel rail', [1.55, 1.12, 0.02], ['front'], 'power'],
  ['Door opening, moved 26 cm, with a new lintel', [0.82, 1.4, 0], ['front'], null, true],
  ['Part of the old door opening, bricked up', [0.29, 1.4, 0], ['front'], null, true],
  ['Toilet drain', [1.05, 0.20, 2.37], ['wc'], 'drain', true],
  ['Drain of the small sink', [0.6, 0.263, 1.98], ['wc'], 'drain'],
  ['Water for the small sink', [0.35, 0.62, 1.98], ['wc'], 'cold', true],
  ['Water tank, already inside this wall', [1.13, 0.90, 2.50], ['wc'], 'cold', true],
  ['Two USB-C ports, to charge a phone', [1.20, 1.255, 2.02], ['wc'], 'power', true],
  ['USB-C port for the speaker', [1.90, 1.205, 0.045], ['right'], 'power', true],
  ['Shelf lights in the toilet room, low voltage', [1.215, 1.74, 2.37], ['wc'], 'low', true],
  ['Ceiling light', [0.60, 2.53, 2.37], ['wc'], 'power', true],
  ['Light switch, on the hallway side', [-0.15, 1.05, 1.86], ['wc'], 'power'],
  ['Three pipes in grey insulation', [2.25, 1.95, 1.28], ['bedroom'], 'drain'],
  ['Two pipes in silver foil', [2.26, 1.85, 1.55], ['bedroom'], 'air'],
  ['Cold meter, blue handles', [2.46, 0.13, 1.45], ['bedroom'], 'cold'],
  ['Upper meter, green handles: probably hot water', [2.46, 0.27, 1.33], ['bedroom'], 'hot'],
  ['Hole that is already there, water goes in here', [2.32, 1.50, 1.72], ['bedroom'], 'cold'],
  ['Water to the old bedroom sink', [2.15, 0.52, 2.05], ['bedroom'], 'cold'],
  ['Drain of the old bedroom sink', [2.19, 0.36, 2.30], ['bedroom'], 'drain'],
  ['Shaft and toilet room are behind this part', [2.12, 1.7, 2.4], ['bedroom'], null],
];

const shared = (views) => views.length > 0 && views.every((v) => v === 'wc' || v === 'bedroom');
const NOOK_RUNS = [
  ...RUNS.filter(([, views]) => shared(views)),
  ['cold', [], [[2.22, 0.10, 1.19], [2.42, 0.10, 1.19], [2.42, 0.10, 1.68], [2.32, 0.10, 1.68], [2.32, 1.00, 1.68], [1.985, 1.00, 1.68], [1.985, UP.cold, 1.68], [0.40, UP.cold, 1.68], [0.40, UP.cold, 1.79]]],
  ['hot', [], [[2.22, 0.24, 1.59], [2.42, 0.24, 1.59], [2.42, 0.24, 1.10], [2.32, 0.24, 1.10], [2.32, 1.08, 1.10], [2.32, 1.08, 1.60], [1.985, 1.08, 1.60], [1.985, UP.hot, 1.60], [0.30, UP.hot, 1.60], [0.30, UP.hot, 1.79]]],
  ['cold', [], [[0.40, UP.cold, 1.79], [0.40, 0.62, 1.79], [0.015, 0.62, 1.79], [0.015, 0.62, 1.34], [0.07, 0.62, 1.34]]],
  ['hot', [], [[0.30, UP.hot, 1.79], [0.30, 0.70, 1.79], [0.015, 0.70, 1.79], [0.015, 0.70, 1.44], [0.07, 0.70, 1.44]]],
  ['cold', [], [[1.985, 1.00, 1.68], [1.93, 1.00, 1.68], [1.93, 1.00, 1.58]]],
  ['cold', [], [[1.93, 1.00, 1.68], [1.93, 0.50, 1.68], [1.93, 0.50, 1.54], [1.80, 0.50, 1.54]]],
  ['cold', [], [[1.985, 1.00, 1.68], [1.985, 0.92, 1.68], [1.985, 0.92, 0.958], [1.495, 0.92, 0.958], [1.495, 1.04, 0.958]]],
  ['hot', [], [[1.985, 1.08, 1.60], [1.985, 1.01, 1.60], [1.985, 1.01, 0.958], [1.60, 1.01, 0.958], [1.60, 1.08, 0.958], [1.575, 1.08, 0.958]]],
  ['warm', [], [[1.56, 1.17, 0.93], [1.56, 1.22, 0.93], [1.91, 1.22, 0.93], [1.91, UP.warm, 0.93], [1.91, UP.warm, 0.45], [1.55, UP.warm, 0.45], [1.55, 2.5, 0.45]]],
  ['warm', [], [[1.58, 1.12, 0.925], [1.685, 1.12, 0.925], [1.685, 1.10, 0.885]]],
  ['warm', [], [[1.525, 1.04, 0.915], [1.525, 0.35, 0.915], [1.525, 0.35, 0.885]]],
  ['drain', [], [[1.80, 0.23, 1.40], [1.90, 0.23, 1.40], [1.90, 0.205, 1.99], [1.46, 0.195, 1.99]], 0.055],
  ['drain', [], [[0.10, 0.50, 1.40], [0.04, 0.50, 1.40], [0.04, 0.485, 1.795], [0.65, 0.47, 1.795], [0.65, 0.20, 1.795], [0.65, -0.11, 1.795]], 0.022],
  ['drain', [], [[1.96, -0.03, 0.45], [1.96, -0.075, 0.45], [1.96, -0.085, 1.70], [1.46, -0.095, 1.90], [1.45, -0.10, 2.0]]],
  ['air', [], [[1.83, 2.28, 1.79], [1.83, 2.28, 1.97], [1.70, 2.28, 2.12]], 0.045],
  ['power', [], [[0.70, UP.power, -0.55], [0.70, UP.power, 0.55]]],
  ['power', [], [[0.70, UP.power, 0.55], [0.53, UP.power, 0.55], [0.53, UP.power, 0.45], [0.53, 2.56, 0.45]]],
  ['power', [], [[0.70, UP.power, 0.55], [0.70, UP.power, 1.10], [1.38, UP.power, 1.10], [1.38, UP.power, 1.40], [1.38, 2.56, 1.40]]],
  ['power', [], [[0.70, UP.power, 0.55], [0.015, UP.power, 0.55], [0.015, UP.power, 1.39], [0.015, 1.65, 1.39]]],   // sink mirror
  ['power', [], [[0.015, UP.power, 1.39], [0.015, UP.power, 1.785], [0.19, UP.power, 1.785], [0.19, 1.04, 1.785]]],   // the two sockets, around the corner
  ['power', [], [[1.38, UP.power, 1.10], [1.56, UP.power, 1.10], [1.56, UP.power, 1.785], [1.56, 0.42, 1.785]]],
  ['power', ['wc'], [[0.60, UP.power, 2.37], [0.60, UP.power, 2.805], [1.215, UP.power, 2.805], [1.215, 0.27, 2.805], [1.215, 0.27, 2.47], [1.08, 0.27, 2.47]]],
  ['low', ['wc'], [[1.215, 1.40, 2.37], [1.215, 0.12, 2.37], [1.10, 0.12, 2.37]]],   // the light under the TOTO, on from the shelf lights
  ['cold', ['wc'], [[1.17, 0.80, 2.27], [1.17, 0.27, 2.27], [1.08, 0.27, 2.27]]],
  ['power', [], [[1.38, UP.power, 1.10], [1.60, UP.power, 1.10], [1.60, UP.power, 1.785], [1.60, 2.28, 1.785], [1.76, 2.28, 1.785]]],
  ['power', [], [[1.60, UP.power, 1.785], [1.97, UP.power, 1.785], [1.97, 1.255, 1.785], [1.97, 1.255, 1.755]]],   // USB-C port for the speaker
  ['power', [], [[0.70, UP.power, 1.10], [0.98, UP.power, 1.10], [0.98, UP.power, 1.785], [0.98, 0.62, 1.785]]],
  ['power', [], [[0.98, UP.power, 1.10], [0.98, UP.power, 1.30]]],
  ['low', [], [[1.975, 2.52, 0.45], [1.975, 1.65, 0.45]]],
  ['low', [], [[0.98, UP.low, 1.30], [1.975, UP.low, 1.30], [1.975, 1.50, 1.30]]],
  ['low', [], [[1.975, UP.low, 1.30], [1.975, UP.low, 0.855], [1.975, 2.52, 0.855], [1.975, 2.52, 0.04]]],
  ['low', [], [[0.98, UP.low, 1.30], [0.015, UP.low, 1.30], [0.015, 0.24, 1.30], [0.05, 0.24, 1.30]]],
];
const NOOK_LABELS = [
  ...LABELS.filter(([, , views]) => shared(views)),
  ['New toilet drain, 11 cm, about 50 cm to the shaft', [1.90, 0.23, 1.62], [], 'drain', true],
  ['Slot in the brick for the sink drain', [0.35, 0.478, 1.79], [], 'drain', true],
  ['Old sink drain, already there. Find out where it goes under the floor', [0.65, 0.15, 1.79], [], 'drain', true],
  ['Shower drain, under the floor', [1.96, 0, 0.45], [], 'drain', true],
  ['Water comes in here, behind the toilet', [1.985, 1.02, 1.66], [], 'cold', true],
  ['Old sink pipes, already there', [0.35, 1.5, 1.79], [], 'hot', true],
  ['Hidden water tank', [1.86, 0.86, 1.40], [], 'cold', true],
  ['Shower control, 1.10 m high', [1.525, 1.10, 0.865], [], 'warm', true],
  ['Rain head', [1.55, 2.5, 0.45], [], 'warm', true],
  ['Hose outlet for the pool, 35 cm high', [1.525, 0.35, 0.865], [], 'warm', true],
  ['Extractor, stays where it is', [1.83, 2.28, 1.78], [], 'air', true],
  ['Two sockets, 1 m high', [0.19, 1.0, 1.78], [], 'power', true],
  ['Wireless light buttons, no cable', [1.04, 1.15, 0.9375], [], null, true],
  ['Socket by the toilet, 40 cm high', [1.56, 0.40, 1.78], [], 'power', true],
  ['USB-C port for the speaker', [1.985, 1.255, 1.755], [], 'power', true],
  ['Light under the TOTO toilet, low voltage', [1.10, 0.12, 2.37], ['wc'], 'low', true],
  ['TOTO toilet: fixed cable, no plug', [1.10, 0.27, 2.47], ['wc'], 'power', true],
  ['LED strip along the top of the shower', [1.97, 2.52, 0.20], [], 'low', true],
  ['Heated mirror above the sink', [0.034, 1.80, 1.39], [], 'power', true],
  ['Shaving mirror with light and heating, 24 V', [1.966, 1.65, 0.45], [], 'low', true],
  ['Power comes in from the hallway', [0.70, 2.71, -0.2], [], 'power', true],
];

const onlyWC = (views) => views.length > 0 && views.every((v) => v === 'wc');
const NUCLEAR_RUNS = [
  ...RUNS.filter(([, views]) => onlyWC(views)),
  ['cold', [], [[2.22, 0.18, 1.19], [2.06, 0.18, 1.19], [2.06, 0.18, 1.72], [2.19, 0.18, 1.72], [2.19, UP.cold, 1.72], [0.40, UP.cold, 1.72], [0.40, UP.cold, 1.79]]],
  ['hot', [], [[2.22, 0.36, 1.59], [2.06, 0.36, 1.59], [2.06, 0.36, 1.08], [2.19, 0.36, 1.08], [2.19, UP.hot, 1.08], [2.19, UP.hot, 1.60], [0.30, UP.hot, 1.60], [0.30, UP.hot, 1.79]]],
  ['cold', [], [[0.40, UP.cold, 1.79], [0.40, 0.62, 1.79], [0.48, 0.62, 1.79], [0.48, 0.62, 1.74]]],
  ['hot', [], [[0.30, UP.hot, 1.79], [0.30, 0.55, 1.79], [0.58, 0.55, 1.79], [0.58, 0.55, 1.74]]],
  ['cold', [], [[1.93, UP.cold, 1.72], [1.93, 1.00, 1.72], [1.76, 1.00, 1.72]]],
  ['cold', [], [[1.93, 1.00, 1.72], [1.93, 0.50, 1.72], [1.69, 0.50, 1.72], [1.69, 0.50, 1.60]]],
  ['cold', [], [[2.19, UP.cold, 1.72], [2.29, UP.cold, 1.72], [2.29, UP.cold, 0.965], [2.29, 1.17, 0.965]]],
  ['hot', [], [[2.19, UP.hot, 1.08], [2.19, UP.hot, 0.965], [2.19, 1.17, 0.965]]],
  ['warm', [], [[2.18, 1.13, 0.965], [2.13, 1.13, 0.965], [2.13, UP.warm, 0.965], [2.13, UP.warm, 0.48], [2.87, UP.warm, 0.48], [2.87, 2.5, 0.48]]],
  ['warm', [], [[2.30, 1.13, 0.965], [2.35, 1.13, 0.965], [2.35, UP.warm, 0.965], [2.35, UP.warm, 1.32], [2.87, UP.warm, 1.32], [2.87, 2.5, 1.32]]],
  ['warm', [], [[2.30, 1.07, 0.965], [2.39, 1.07, 0.965], [2.39, 1.07, 1.10], [2.39, 1.65, 1.10], [2.39, 1.65, 1.52], [2.44, 1.65, 1.52]]],
  ['warm', [], [[2.24, 1.04, 0.965], [2.24, 0.66, 0.965], [2.39, 0.66, 0.965], [2.39, 0.66, 1.36], [2.44, 0.66, 1.36]]],
  ['drain', [], [[1.55, 0.23, 1.60], [1.55, 0.225, 1.74], [1.49, 0.21, 1.90], [1.46, 0.20, 2.0]], 0.055],
  ['drain', [], [[0.53, 0.50, 1.70], [0.53, 0.48, 1.795], [0.65, 0.47, 1.795], [0.65, 0.20, 1.795], [0.65, -0.11, 1.795]], 0.022],
  ['drain', [], [[2.87, -0.03, 1.74], [2.87, -0.075, 1.74], [2.05, -0.092, 1.74], [1.47, -0.10, 1.80], [1.45, -0.105, 2.0]]],
  ['air', [], [[1.83, 2.28, 1.79], [1.83, 2.28, 1.97], [1.70, 2.28, 2.12]], 0.045],
  ['power', [], [[0.70, UP.power, -0.55], [0.70, UP.power, 0.55]]],
  ['power', [], [[0.70, UP.power, -0.30], [1.17, UP.power, -0.30], [1.17, UP.power, -0.135], [1.17, 1.10, -0.135]]],
  ['power', [], [[0.70, UP.power, 0.55], [0.55, UP.power, 0.55], [0.55, UP.power, 0.85], [0.55, 2.56, 0.85]]],
  ['power', [], [[0.70, UP.power, 0.55], [1.45, UP.power, 0.55], [1.45, UP.power, 0.85], [1.45, 2.56, 0.85]]],
  ['power', [], [[1.45, UP.power, 0.55], [2.87, UP.power, 0.55], [2.87, UP.power, 0.90], [2.87, 2.56, 0.90]]],
  ['power', [], [[0.70, UP.power, 0.55], [0.70, UP.power, 1.20], [0.20, UP.power, 1.20], [0.20, UP.power, 1.785], [0.20, 1.04, 1.785]]],
  ['power', [], [[0.70, UP.power, 1.20], [0.70, UP.power, 1.785], [0.70, 1.80, 1.785], [0.56, 1.80, 1.785]]],
  ['power', [], [[0.70, UP.power, 1.20], [1.20, UP.power, 1.20], [1.20, UP.power, 1.785], [1.20, 0.48, 1.785]]],
  ['power', [], [[1.20, UP.power, 1.20], [1.70, UP.power, 1.20], [1.70, UP.power, 1.785], [1.70, 2.28, 1.785], [1.76, 2.28, 1.785]]],
  ['power', [], [[0.55, UP.power, 0.55], [0.015, UP.power, 0.55], [0.015, 0.66, 0.55]]],
  ['power', [], [[1.20, UP.power, 1.20], [1.20, UP.power, 1.05]]],
  ['low', [], [[1.20, UP.low, 1.00], [3.30, UP.low, 1.00], [3.30, 1.75, 1.00], [3.30, 1.75, 0.60], [3.30, 1.75, 0.46]]],
  ['low', [], [[3.30, UP.low, 1.00], [3.30, UP.low, 1.72], [3.30, 1.40, 1.72], [3.30, 1.40, 1.60]]],
  ['low', [], [[1.30, UP.low, 1.00], [1.30, UP.low, 1.785], [1.30, 1.50, 1.785]]],
  ['low', [], [[1.20, UP.low, 1.00], [0.90, UP.low, 1.00], [0.90, UP.low, 1.785], [0.90, 0.26, 1.785], [0.90, 0.26, 1.74]]],
];
const NUCLEAR_LABELS = [
  ...LABELS.filter(([, , views]) => onlyWC(views)),
  ["The building's shared pipes stay where they are", [2.22, 1.9, 1.28], [], 'drain', true],
  ['Water meters move to this side, behind a hatch', [2.04, 0.30, 1.40], [], 'cold', true],
  ['Old bedroom wall: a way in is cut here', [2.06, 2.2, 0.46], [], null, true],
  ['New wall in the bedroom, 1.30 m further back', [3.36, 1.3, 1.25], [], null, true],
  ['New toilet drain, 11 cm, about 30 cm to the shaft', [1.51, 0.22, 1.80], [], 'drain', true],
  ['Old sink drain, already there. Find out where it goes under the floor', [0.65, 0.15, 1.79], [], 'drain', true],
  ['Shower drain, 1.5 m under the floor', [2.60, -0.02, 1.74], [], 'drain', true],
  ['Old sink pipes, already there', [0.35, 1.5, 1.79], [], 'hot', true],
  ['Hidden water tank', [1.55, 0.86, 1.70], [], 'cold', true],
  ['Shower control, 1.10 m high', [2.24, 1.10, 0.90], [], 'warm', true],
  ['Rain head', [2.87, 2.5, 0.48], [], 'warm', true],
  ['Rain head', [2.87, 2.5, 1.32], [], 'warm', true],
  ['Outlet for the tub and the pool, 66 cm high', [2.44, 0.66, 1.36], [], 'warm', true],
  ['Extractor, stays where it is', [1.83, 2.28, 1.78], [], 'air', true],
  ['Two sockets, 1 m high', [0.24, 1.0, 1.78], [], 'power', true],
  ['Heated mirror above the sink', [0.60, 1.80, 1.766], [], 'power', true],
  ['Heated mirror in the shower, low voltage', [3.286, 1.60, 0.46], [], 'low', true],
  ['Power comes in from the hallway', [0.70, 2.71, -0.2], [], 'power', true],
];

function bent(points, bend) {
  const p = points.map((q) => V(...q)), path = new THREE.CurvePath(); let from = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]), k = Math.min(bend, a.length() * 0.48, b.length() * 0.48);
    const s = p[i].clone().addScaledVector(a.normalize(), k), e = p[i].clone().addScaledVector(b.normalize(), k);
    if (from.distanceTo(s) > 1e-4) path.add(new THREE.LineCurve3(from, s));
    path.add(new THREE.QuadraticBezierCurve3(s, p[i], e)); from = e;
  }
  path.add(new THREE.LineCurve3(from, p[p.length - 1]));
  return path;
}

function clay(seed) {
  const n = 256, make = () => Object.assign(document.createElement('canvas'), { width: n, height: n / 2 }), face = make(), relief = make(), R = rng(seed);
  const f = face.getContext('2d'), g = relief.getContext('2d');
  f.fillStyle = '#e9e4df'; f.fillRect(0, 0, n, n); g.fillStyle = '#909090'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) {
    const x = R() * n, y = R() * n / 2, r = 1 + R() * R() * 16, l = R(), a = 0.05 + R() * 0.12, h = r * (0.4 + R() * 0.6), t = R() * 3;
    for (const [c, v] of [[f, l > 0.5 ? '255,250,240' : '96,60,40'], [g, l > 0.5 ? '255,255,255' : '0,0,0']]) { c.fillStyle = `rgba(${v},${a})`; c.beginPath(); c.ellipse(x, y, r, h, t, 0, 7); c.fill(); }
  }
  for (let i = 0; i < 7; i++) { f.fillStyle = `rgba(186,180,170,${0.25 + R() * 0.35})`; f.beginPath(); f.ellipse(R() * n, R() > 0.5 ? 0 : n / 2, 12 + R() * 40, 3 + R() * 12, 0, 0, 7); f.fill(); }
  const map = new THREE.CanvasTexture(face), bumpMap = new THREE.CanvasTexture(relief); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 2.2, roughness: 0.95 });
}

export const faceOf = (k) => { const f = FACES[k]; return { ...f, at: V(...f.at), from: new THREE.Vector3(f.from[0], f.from[1], -f.from[2]) }; };

export function buildBones(L) {
  const nook = L.id === 'nook', big = !!L.pier;
  const { w: W, d: D } = useRoom(L), { h: H, t: T } = ROOM, R = rng(7);
  const WC = { z0: D + T, z1: D + T + 0.9, x1: 1.23 }, SHAFT = WC.x1 + 0.05; // 0.9 m wide on the map; measured 1.10 m deep up to the wall with the tank in it, which is drawn open here
  const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);
  const std = (o) => new THREE.MeshStandardMaterial(o), mat = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, std({ color: v.color, roughness: 0.42 })]));
  mat.air = std({ color: '#b9c0c4', metalness: 0.85, roughness: 0.36 });
  const M = { mortar: std({ color: '#aaa49a', roughness: 1 }), concrete: std({ color: '#b3aea5', roughness: 1 }), box: std({ color: '#eeeae2', roughness: 0.6 }), brass: std({ color: '#c9a24f', metalness: 1, roughness: 0.35 }), frame: std({ color: '#2d5d93', roughness: 0.5 }), tank: std({ color: '#3b3f42', roughness: 0.7 }), wrap: std({ color: '#5b5f63', roughness: 0.95 }), foil: std({ color: '#d7dadc', metalness: 0.95, roughness: 0.3 }), steel: std({ color: '#c8cbcc', metalness: 0.9, roughness: 0.35 }), green: std({ color: '#2f8f4e', roughness: 0.5 }) };
  const put = (m, views, parent = root) => { m.castShadow = m.receiveShadow = true; m.userData.views = views; parent.add(m); return m; };
  const box = (x0, x1, y0, y1, z0, z1, material, views, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), material); m.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); return put(m, views, parent); };
  const rod = (a, b, r, material, views) => { const p = V(...a), q = V(...b), dir = q.clone().sub(p), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 40), material); m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); return put(m, views); };

  const skins = [clay(3), clay(11), clay(29)], tones = ['#c9713f', '#c4683a', '#b85a35', '#cf8350', '#d29a63', '#a94b32', '#bb6a45', '#d1a878', '#98503a'];
  const BL = 0.235, BH = H / 20, J = 0.014, walls = {}; // his bricks are about 22 × 11 cm on the face
  function brickWall(name, along, b0, b1, t0, t1, { door = null, open = null } = {}) {
    const grp = walls[name] = new THREE.Group(); root.add(grp);
    const lintel = door && { a0: door.a0 - 0.1, a1: door.a1 + 0.1, y0: door.y1, y1: door.y1 + 0.12 }, solid = door ? [door, lintel] : [], turned = along === 'z', thick = t1 - t0;
    const block = (a0, a1, y0, y1, d0, d1, m) => (turned ? box(d0, d1, y0, y1, a0, a1, m, null, grp) : box(a0, a1, y0, y1, d0, d1, m, null, grp));
    let beds = [[b0, b1, 0, H]]; // the mortar, a little behind the face of the bricks
    for (const h of [door, open].filter(Boolean)) beds = beds.flatMap(([a0, a1, y0, y1]) => [[a0, Math.max(a0, h.a0), y0, y1], [Math.min(a1, h.a1), a1, y0, y1], [Math.max(a0, h.a0), Math.min(a1, h.a1), y0, h.y0], [Math.max(a0, h.a0), Math.min(a1, h.a1), h.y1, y1]]).filter(([a0, a1, y0, y1]) => a1 - a0 > 1e-3 && y1 - y0 > 1e-3);
    for (const [a0, a1, y0, y1] of beds) block(a0, a1, y0, y1, t0 + 0.007, t1 - 0.007, M.mortar);
    if (lintel) block(Math.max(b0, lintel.a0), Math.min(b1, lintel.a1), lintel.y0, lintel.y1, t0, t1, M.concrete);
    const lots = skins.map(() => []); // stretcher bond, cut at the ends, the door and the lintel
    for (let c = 0; c < 20; c++) {
      const y0 = c * BH + J / 2, y1 = (c + 1) * BH - J / 2;
      for (let a = b0 - (c % 2 ? BL / 2 : 0); a < b1; a += BL) {
        let parts = [[Math.max(b0, a + J / 2), Math.min(b1, a + BL - J / 2), y0, y1]];
        if (open && a + BL / 2 > open.a0 && a + BL / 2 < open.a1 && y0 > open.y0 && y1 < open.y1 + 0.01) continue;
        for (const h of solid) parts = parts.flatMap(([p0, p1, q0, q1]) => {
          if (p1 <= h.a0 || p0 >= h.a1 || q1 <= h.y0 + 0.004 || q0 >= h.y1 - 0.004) return [[p0, p1, q0, q1]];
          return [[p0, h.a0, q0, q1], [h.a1, p1, q0, q1], ...(q1 > h.y1 + 0.02 ? [[Math.max(p0, h.a0), Math.min(p1, h.a1), h.y1, q1]] : []), ...(q0 < h.y0 - 0.02 ? [[Math.max(p0, h.a0), Math.min(p1, h.a1), q0, h.y0]] : [])].filter(([u, v]) => v - u > 0.02);
        });
        for (const p of parts) if (p[1] - p[0] > 0.02) lots[Math.floor(R() * 3)].push(p);
      }
    }
    lots.forEach((lot, i) => {
      if (!lot.length) return;
      const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(BL - J, BH - J, thick - 0.004, 2, 0.005), skins[i], lot.length), o = new THREE.Object3D(), col = new THREE.Color();
      lot.forEach(([a0, a1, y0, y1], k) => {
        const a = (a0 + a1) / 2, t = (t0 + t1) / 2; o.position.copy(turned ? V(t, (y0 + y1) / 2, a) : V(a, (y0 + y1) / 2, t));
        o.rotation.set((R() - 0.5) * 0.008, (turned ? Math.PI / 2 : 0) + (R() > 0.5 ? Math.PI : 0), (R() - 0.5) * 0.01); o.scale.set((a1 - a0) / (BL - J), (y1 - y0) / (BH - J), 1 + (R() - 0.5) * 0.03);
        o.updateMatrix(); mesh.setMatrixAt(k, o.matrix); mesh.setColorAt(k, col.set(tones[Math.floor(R() * tones.length)]).multiplyScalar(0.88 + R() * 0.2));
      });
      put(mesh, null, grp);
    });
  }
  const W0 = L.oldW ?? W; // where the old bedroom wall stands
  brickWall('left', 'z', 0, D, -T, 0);
  if (big) { // the way in, cut out of the old wall under a new lintel, and steel studs for the new walls
    brickWall('old', 'z', 0, D, W0, W0 + T, { door: { a0: 0, a1: L.pier.z0, y0: 0, y1: L.pier.lintel.y }, open: { a0: L.pier.hatch.z0 - 0.02, a1: L.pier.hatch.z1 + 0.22, y0: 0.10, y1: 0.52 } });
    walls.right = new THREE.Group(); root.add(walls.right);
  } else brickWall('right', 'z', 0, D, W, W + T, { open: { a0: 1.60, a1: D, y0: 1.36, y1: 1.76 } });                       // the hole in the photo, near the shaft corner
  brickWall('back', 'x', -T, W0 + T, D, D + T, { open: { a0: 1.33, a1: 1.78, y0: 0.03, y1: 2.06 } });                // open in the photo too: you look into the shaft
  brickWall('front', 'x', -T, W0 + T, -T, 0, { door: { a0: L.door.x0, a1: L.door.x1, y0: 0, y1: 2.05 } });
  brickWall('wcHall', 'z', WC.z0, WC.z1, -T, 0, { door: { a0: WC.z0 + 0.07, a1: WC.z1 - 0.07, y0: 0, y1: 2.05 } });
  brickWall('wcShaft', 'z', WC.z0, WC.z1, WC.x1, SHAFT);
  brickWall('wcFar', 'x', -T, W0, WC.z1, WC.z1 + T);
  brickWall('bed', 'z', WC.z0, WC.z1 + T, W0, W0 + T);
  if (big) {
    const c = 0.02, X0 = W0 + T, X1 = W + T, end = (a, b) => { const n = Math.round((b - a) / 0.4); return Array.from({ length: n + 1 }, (_, i) => a + c + i * (b - a - 2 * c) / n); };
    for (const [g, z0, z1] of [['front', -T, 0], ['back', D, D + T]]) { for (const x of end(X0, X1)) box(x - c, x + c, 0, H, z0 + 0.02, z1 - 0.02, M.steel, null, walls[g]); for (const y of [0, H - 0.04]) box(X0, X1, y, y + 0.04, z0 + 0.02, z1 - 0.02, M.steel, null, walls[g]); }
    for (const z of [0.02, 0.44, 0.96, 1.70]) box(W + 0.02, X1 - 0.02, 0, H, z - c, z + c, M.steel, null, walls.right);
    for (const y of [0, H - 0.04]) box(W + 0.02, X1 - 0.02, y, y + 0.04, 0, D, M.steel, null, walls.right);
    for (const y of [1.04, 1.42, 1.86]) box(W + 0.02, X1 - 0.02, y, y + 0.04, 0.96, 1.70, M.steel, null, walls.right);   // around the niches
  }

  const ch = big ? { x0: 1.40, x1: 3.24, z0: 1.69, z1: D } : nook ? { x0: 1.89, x1: W, z0: 0.08, z1: D } : { x0: 0.18, x1: 1.54, z0: 1.58, z1: D };
  for (const [x0, x1, z0, z1] of [[0, W, 0, ch.z0], [0, ch.x0, ch.z0, D], [ch.x1, W, ch.z0, D]].filter(([p, q]) => q - p > 1e-3)) box(x0, x1, -0.12, 0, z0, z1, M.concrete, null);
  box(ch.x0, ch.x1, -0.135, -0.12, ch.z0, ch.z1, M.concrete, null);
  { const d = L.drain; box(d.x0, d.x1, -0.03, 0.002, d.z0, d.z1, M.steel, ['back']); }
  box(0, WC.x1, -0.12, 0, WC.z0, WC.z1, M.concrete, ['wc']);
  if (!big) box(W + T, W + T + 0.62, -0.12, 0, 0, WC.z1 + T, M.concrete, ['bedroom']);

  const sunk = L.wallShelves; // shelves in the solid wall, without lights
  const mid = sunk && (L.wallShelves.x0 + L.wallShelves.x1) / 2;
  const runs = big ? NUCLEAR_RUNS : nook ? NOOK_RUNS : RUNS;
  for (const [kind, views, pts, r = KINDS[kind].r] of runs) {
    const path = bent(pts, Math.max(0.035, r * 2.2)), len = path.getLength();
    put(new THREE.Mesh(new THREE.TubeGeometry(path, Math.ceil(len / 0.012), r, 14), mat[kind]), views);
    if (['power', 'low', 'drain', 'air'].includes(kind)) continue;
    for (const end of [pts[0], pts[pts.length - 1]]) if (end[1] < 2.4) { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 1.7, 20, 14), M.brass); s.position.copy(V(...end)); put(s, views); } // fittings
  }
  const groove = (wall, a, y0, y1, w = 0.05) => (wall === 'left' ? box(-0.004, 0.003, y0, y1, a - w / 2, a + w / 2, M.mortar, null, walls.left) : box(a - w / 2, a + w / 2, y0, y1, -0.004, 0.003, M.mortar, null, walls.front));
  if (big) {
    const up = (x0, x1, y0, y1 = H) => box(x0, x1, y0, y1, D - 0.003, D + 0.004, M.mortar, null, walls.back);
    up(0.26, 0.44, 0.5); up(0.44, 0.62, 0.5, 0.67); up(0.61, 0.69, 0, 0.5); up(0.175, 0.225, 0.95); up(0.675, 0.725, 1.75); up(0.875, 0.925, 0.22); groove('left', 0.55, 0.62, H, 0.045);
  } else if (nook) {
    const slot = (x0, x1, y0, y1) => box(x0, x1, y0, y1, D - 0.003, D + 0.004, M.mortar, null, walls.back), up = (z0, z1, y0) => box(W - 0.003, W + 0.004, y0, H, z0, z1, M.mortar, null, walls.right);
    slot(0, 0.70, 0.44, 0.53); slot(0.61, 0.69, 0, 0.5); slot(0.26, 0.44, 0.58, H); slot(0, 0.44, 0.58, 0.74); slot(0.955, 1.005, 0.6, H); slot(1.54, 1.58, 0.4, H); up(1.56, 1.72, 0.95);
    groove('left', 1.165, 0.95, H, 0.045); groove('left', 1.39, 0.6, H, 0.17); groove('left', 1.30, 0.2, H, 0.03); groove('front', 1.35, 1.0, H, 0.14); groove('front', 1.35, 0.32, 1.0, 0.045); groove('front', 1.47, 1.1, H, 0.04); groove('front', 1.19, 1.02, 1.7, 0.04);
  } else {
    groove('left', 0.172, 0.95, H, 0.045); groove('left', 0.40, 0.45, H, 0.15); groove('left', 0.62, 0.2, H, 0.035); groove('left', 1.35, 1.6, H, 0.035); groove('front', 1.45, 1.08, H, 0.045);
  }

  rod([1.63, -0.2, 2.16], [1.63, 2.75, 2.16], 0.10, mat.air, ['back', 'wc']);
  for (let y = 0.1; y < 2.7; y += 0.32) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.1005, 0.003, 8, 60), mat.air); t.rotation.x = Math.PI / 2; t.position.copy(V(1.63, y, 2.16)); put(t, ['back', 'wc']); } // raised seams
  rod([1.45, -0.2, 2.02], [1.45, 2.75, 2.02], 0.0625, mat.drain, ['back', 'wc']);

  for (const [z, r, m] of [[1.19, 0.020, M.wrap], [1.28, 0.027, M.wrap], [1.37, 0.030, M.wrap], [1.50, 0.036, M.foil], [1.59, 0.036, M.foil]]) rod([2.22, -0.2, z], [2.22, 2.75, z], r, m, big ? [] : ['bedroom']);
  if (big) for (const [y, z, handle] of [[0.18, 1.45, mat.cold], [0.36, 1.33, M.green]]) { // the meters, turned towards the hatch
    rod([2.08, y, z], [2.01, y, z], 0.045, M.brass, []); rod([2.01, y, z], [1.985, y, z], 0.041, M.box, []);
    for (const s of [-0.1, 0.1]) { rod([2.06, y, z + s - 0.02], [2.06, y, z + s + 0.02], 0.016, M.brass, []); box(2.03, 2.042, y - 0.006, y + 0.006, z + s - 0.035, z + s + 0.035, handle, []); }
  } else for (const [y, z, handle] of [[0.10, 1.45, mat.cold], [0.24, 1.33, M.green]]) {
    rod([2.42, y - 0.02, z], [2.42, y + 0.045, z], 0.045, M.brass, ['bedroom']); rod([2.42, y + 0.045, z], [2.42, y + 0.075, z], 0.041, M.box, ['bedroom']);
    for (const s of [-0.1, 0.1]) { rod([2.42, y, z + s - 0.02], [2.42, y, z + s + 0.02], 0.016, M.brass, ['bedroom']); box(2.415, 2.425, y + 0.02, y + 0.032, z + s - 0.035, z + s + 0.035, handle, ['bedroom']); }
  }

  const pad = std({ color: '#d07a3c', roughness: 0.5, transparent: true, opacity: 0.5 });   // heating pads behind the two mirrors
  if (big) {
    rod([2.24, 1.10, 1.0], [2.24, 1.10, 0.91], 0.075, M.brass, []);                       // body of the shower control
    for (const { x, z } of L.rains) rod([x, 2.47, z], [x, 2.53, z], 0.016, M.brass, []);
    box(1.34, 1.76, 0.62, 1.06, 1.66, 1.77, M.tank, []);                                  // cistern in its frame
    for (const x of [1.29, 1.81]) box(x - 0.02, x + 0.02, 0, 1.14, 1.68, 1.72, M.frame, []);
    for (const y of [0.10, 0.34, 1.12]) box(1.31, 1.79, y - 0.02, y + 0.02, 1.685, 1.715, M.frame, []);
    rod([1.55, 0.62, 1.70], [1.55, 0.36, 1.70], 0.024, M.tank, []); rod([1.55, 0.36, 1.71], [1.55, 0.36, 1.60], 0.024, M.tank, []);
    rod([1.83, 2.28, 1.80], [1.83, 2.28, 1.785], 0.085, M.box, []);                       // extractor
    for (const [x, y, q] of [[0.20, 1.0, 0.036], [0.285, 1.0, 0.036], [0.56, 1.80, 0.024]]) rod([x, y, 1.8], [x, y, 1.772], q, M.box, []);
    rod([0, 0.62, 0.55], [0.028, 0.62, 0.55], 0.036, M.box, []);                          // towel rail
    box(0.33, 0.73, 1.45, 2.05, 1.766, 1.770, pad, []); box(3.286, 3.290, 1.32, 2.18, 0.25, 0.67, pad, []);
    rod([1.17, 1.05, -T], [1.17, 1.05, -T - 0.03], 0.036, M.box, []);
    box(1.16, 1.24, 0.44, 0.52, 1.74, 1.79, M.box, []);                                   // connection box for the toilet seat
    box(0.62, 0.78, UP.power - 0.03, UP.power + 0.03, 0.50, 0.60, M.box, []);             // junction box
    box(1.12, 1.28, UP.low - 0.02, UP.low + 0.025, 0.94, 1.06, mat.low, []);              // LED transformer
    for (const [x, z] of L.lights) rod([x, 2.50, z], [x, 2.57, z], 0.04, M.steel, []);    // spots
    for (const [x, z] of [[2.14, 0.94], [2.40, 0.94], [2.40, 1.36], [2.40, 1.78]]) box(x - 0.018, x + 0.018, 0, H, z - 0.018, z + 0.018, M.steel, []);   // frame of the block around the pipes
  } else if (nook) {
    rod([1.525, 1.10, 0.88], [1.525, 1.10, 0.96], 0.075, M.brass, []);                  // body of the shower control, in the wall by the toilet
    for (const { x, z } of L.rains) rod([x, 2.47, z], [x, 2.53, z], 0.016, M.brass, []);
    box(1.86, 1.97, 0.62, 1.06, 1.19, 1.61, M.tank, []);                                  // cistern in its frame
    for (const z of [1.14, 1.66]) box(1.88, 1.92, 0, 1.14, z - 0.02, z + 0.02, M.frame, []);
    for (const y of [0.10, 0.34, 1.12]) box(1.885, 1.915, y - 0.02, y + 0.02, 1.16, 1.64, M.frame, []);
    rod([1.90, 0.62, 1.40], [1.90, 0.36, 1.40], 0.024, M.tank, []); rod([1.91, 0.36, 1.40], [1.80, 0.36, 1.40], 0.024, M.tank, []);
    rod([1.83, 2.28, 1.80], [1.83, 2.28, 1.785], 0.085, M.box, []);                       // extractor
    rod([0, 1.65, 1.39], [0.028, 1.65, 1.39], 0.024, M.box, []); for (const x of [0.145, 0.23]) rod([x, 1.0, 1.8], [x, 1.0, 1.772], 0.036, M.box, []);   // sink mirror, two sockets
    rod([0.98, 0.62, 1.8], [0.98, 0.62, 1.772], 0.036, M.box, []);                        // towel rail
    box(0.030, 0.034, 1.35, 1.95, 1.20, 1.58, pad, []); box(1.966, 1.970, 1.40, 1.90, 0.27, 0.63, pad, []);
    box(1.93, 1.98, 0.44, 0.52, 1.17, 1.25, M.box, []);                                   // connection box for the toilet seat
    box(0.62, 0.78, UP.power - 0.03, UP.power + 0.03, 0.50, 0.60, M.box, []);             // junction box
    box(0.90, 1.06, UP.low - 0.02, UP.low + 0.025, 1.24, 1.36, mat.low, []);              // LED transformer
    box(1.955, 1.995, 1.225, 1.285, 1.725, 1.785, M.box, []);                             // the USB-C port for the speaker, with its power supply
    for (const [x, z] of L.lights) rod([x, 2.50, z], [x, 2.57, z], 0.04, M.steel, []);    // spots
    const hole = L.wallShelves;                                      // the studs stand either side of the shelves
    if (hole) for (const y of [hole.y0 - 0.04, hole.y1]) box(hole.x0, hole.x1, y, y + 0.04, 0.90, 0.975, M.steel, []);
    for (const x of [...(hole ? [1.05, hole.x0 - 0.04, hole.x1] : [1.05, 1.42, 1.70]), 1.96]) box(x, x + 0.04, 0, H, 0.90, 0.975, M.steel, []);   // the wall runs to the ceiling
    for (const y of [0, H - 0.04]) box(1.05, 2.0, y, y + 0.04, 0.90, 0.975, M.steel, []);
  } else {
  box(1.90, 1.94, 1.175, 1.235, 0.015, 0.075, M.box, ['right']);                       // the USB-C port for the speaker, with its power supply
  rod([1.5, 1.10, 0.82], [1.5, 1.10, 0.90], 0.075, M.brass, []);                       // body of the shower control
  for (const x of [0.5, 1.3]) rod([x, 2.47, 1.27], [x, 2.53, 1.27], 0.016, M.brass, ['back']);
  box(1.86, 1.98, 0.62, 1.06, 0.19, 0.61, M.tank, ['right']);                          // cistern in its frame
  for (const z of [0.14, 0.66]) box(1.88, 1.92, 0, 1.14, z - 0.02, z + 0.02, M.frame, ['right']);
  for (const y of [0.10, 0.34, 1.12]) box(1.885, 1.915, y - 0.02, y + 0.02, 0.16, 0.64, M.frame, ['right']);
  rod([1.90, 0.62, 0.40], [1.90, 0.36, 0.40], 0.024, M.tank, ['right']); rod([1.91, 0.36, 0.40], [1.80, 0.36, 0.40], 0.024, M.tank, ['right']);
  rod([1.63, 2.28, 1.80], [1.63, 2.28, 1.785], 0.085, M.box, ['back']);                // extractor
  for (const [z, y, r] of [[0.40, 1.65, 0.024], [1.35, 1.65, 0.024]]) rod([0, y, z], [0.028, y, z], r, M.box, ['left']);
  box(0.030, 0.034, 1.05, 2.25, 0.20, 0.60, pad, ['left']); box(0.030, 0.034, 1.40, 1.90, 1.17, 1.53, pad, ['left']);
  rod([1.55, 1.12, 0], [1.55, 1.12, 0.028], 0.036, M.box, ['front']);
  for (const x of [0.11, 0.195, 1.32]) rod([x, 1.0, 0], [x, 1.0, 0.028], 0.036, M.box, ['front']);   // two sockets, light switch
  box(1.93, 1.98, 0.44, 0.52, 0.20, 0.28, M.box, ['right']);                           // connection box for the toilet seat
  box(1.18, 1.32, UP.power - 0.03, UP.power + 0.03, 0.25, 0.35, M.box, ['front']);     // junction box
  box(1.62, 1.78, UP.low - 0.02, UP.low + 0.025, 0.56, 0.68, mat.low, ['right']);      // LED transformer
  for (const x of [0.42, 1.53]) rod([x, 2.50, 0.40], [x, 2.57, 0.40], 0.04, M.steel, []); // spots
  }
  rod([-T, 1.05, 1.86], [-T - 0.03, 1.05, 1.86], 0.036, M.box, ['wc']);
  box(1.13, 1.21, 0.62, 1.06, 2.13, 2.61, M.tank, ['wc']);                                // the tank of the small toilet, in its frame
  for (const z of [2.09, 2.65]) box(1.14, 1.18, 0, 1.14, z - 0.02, z + 0.02, M.frame, ['wc']);
  for (const y of [0.10, 0.34, 1.12]) box(1.145, 1.175, y - 0.02, y + 0.02, 2.11, 2.63, M.frame, ['wc']);
  rod([1.17, 0.62, 2.37], [1.17, 0.36, 2.37], 0.024, M.tank, ['wc']); rod([1.18, 0.36, 2.37], [1.07, 0.36, 2.37], 0.024, M.tank, ['wc']);
  box(1.195, 1.23, 1.235, 1.275, 1.985, 2.055, M.box, ['wc']);                            // the USB-C ports, with their power supply
  box(0.70, 0.86, UP.low - 0.02, UP.low + 0.025, 2.31, 2.43, mat.low, ['wc']);             // their transformer
  rod([0.60, 2.50, 2.37], [0.60, 2.57, 2.37], 0.04, M.steel, ['wc']);

  const studio = new THREE.Group(); root.add(studio);
  const sun = new THREE.DirectionalLight('#fff4e4', 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.01; sun.shadow.radius = 7;
  Object.assign(sun.shadow.camera, { left: big ? -3.2 : -2.8, right: big ? 3.2 : 2.8, top: 3, bottom: -2.8, near: 1, far: 16 });
  const fill = new THREE.DirectionalLight('#eaf1ff', 0.7); fill.position.set(5, 3, -4);
  studio.add(sun, sun.target, fill, new THREE.HemisphereLight('#ffffff', '#cdbfae', 0.7));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.22 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.21; ground.receiveShadow = true; root.add(ground);

  const SHOWN = { back: ['back', 'wcFar'], right: ['right'], left: ['left'], front: ['front'], wc: ['back', 'wcShaft'], bedroom: ['right', 'back', 'bed'] };
  const show = (view, cam) => {
    const p = cam.position, l = p.x > -W / 2, r = p.x < W / 2, clear = { left: l, wcHall: l, right: r, bed: p.x < W0 - W / 2, old: true, back: p.z > -D / 2 || p.x < 1.15 - W / 2, front: p.z < D / 2, wcFar: p.z > D / 2 - WC.z1, wcShaft: true };
    for (const k in walls) walls[k].visible = view === 'inside' || (view === 'model' ? clear[k] : SHOWN[view].includes(k));
    for (const o of root.children) if (o.userData.views) o.visible = !SHOWN[view] || o.userData.views.includes(view);
    const f = faceOf(SHOWN[view] ? view : 'model'), side = new THREE.Vector3(-f.from.z, 0, f.from.x);
    sun.target.position.set(f.at.x, 0.6, f.at.z); sun.position.copy(sun.target.position).addScaledVector(new THREE.Vector3(f.from.x, 0, f.from.z).normalize(), 5).addScaledVector(side.normalize(), 2.4).add(new THREE.Vector3(0, 5.5, 0));
  };
  const labels = (big ? NUCLEAR_LABELS : nook ? [...NOOK_LABELS, ...(sunk ? [['Opening for the shelves, between two studs', [mid, 1.86, 0.90], [], null, true]] : [])] : LABELS).map(([text, at, views, kind, main]) => ({ text, at: V(...at), walls: views, color: kind ? KINDS[kind].color : '#8c8378', main }));
  return { scene, wallMeshes: walls, st: { bg: '#e6e2db' }, studio, door: null, mirrors: [], partition: false, show, labels };
}

export function plainLight(renderer, scene) { // even light from all around; there are no lamps in here to photograph
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04); pm.dispose();
  scene.environment = env.texture; scene.environmentIntensity = 0.55; env.brightness = 0.42; env.balance = new THREE.Vector3(1, 1, 1);
  return env;
}
