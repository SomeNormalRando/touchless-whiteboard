import {
	HAND_LANDMARK_DOTS_DISPLAY_COLOUR,
	HAND_LANDMARK_DOTS_MIN_RADIUS,
	HAND_LANDMARK_DOTS_MAX_RADIUS,
	HAND_LANDMARK_DOTS_CONNECTIONS_DISPLAY_COLOUR,
	HAND_LANDMARK_DOTS_CONNECTIONS_LINE_WIDTH,
	HAND_LANDMARK_CONNECTION_INDICES,
} from "./util/constants.js";

import { normaliseRangeToRange } from "./util/functions.js";

function drawConnectionsBetweenLandmarks(ctx, hand) {
	ctx.strokeStyle = HAND_LANDMARK_DOTS_CONNECTIONS_DISPLAY_COLOUR;
	ctx.lineWidth = HAND_LANDMARK_DOTS_CONNECTIONS_LINE_WIDTH;

	ctx.beginPath();

	for (const [startIndex, endIndex] of HAND_LANDMARK_CONNECTION_INDICES) {
		ctx.moveTo(Math.floor(hand[startIndex][0]), Math.floor(hand[startIndex][1]));
		ctx.lineTo(Math.floor(hand[endIndex][0]), Math.floor(hand[endIndex][1]));
	}
	ctx.stroke();
}

export default function drawHandLandmarks(landmarkCanvasCoords, canvasElement) {
	const ctx = canvasElement.getContext("2d");

	for (const hand of landmarkCanvasCoords) {
		drawConnectionsBetweenLandmarks(ctx, hand);

		// when the landmark is closer to the camera than the wrist is, z will be negative
		// when the landmark is farther from the camera than the wrist is, z will be positive
		// we invert the z values so that landmarks closer to the camera can be rendered as thicker dots
		const zCoords = hand.map((landmark) => -landmark[2]);

		// sort in ascending order
		zCoords.sort((a, b) => a - b);

		const zMin = zCoords[0];
		const zMax = zCoords.at(-1);

		for (const landmark of hand) {
			// convert the range from zMin to zMax into a range from 0 to 1
			// but first invert the z value to be consistent with zCoords
			const normalisedZ = normaliseRangeToRange(-landmark[2], zMin, zMax, 0, 1);

			const handLandMarkDotsRadiusRange = HAND_LANDMARK_DOTS_MAX_RADIUS - HAND_LANDMARK_DOTS_MIN_RADIUS;
			const dotRadius = HAND_LANDMARK_DOTS_MIN_RADIUS + normalisedZ * handLandMarkDotsRadiusRange;

			ctx.rect(
				Math.floor(landmark[0] - dotRadius),
				Math.floor(landmark[1] - dotRadius),
				Math.floor(dotRadius * 2),
				Math.floor(dotRadius * 2),
			);
		}

		ctx.fillStyle = HAND_LANDMARK_DOTS_DISPLAY_COLOUR;
		ctx.fill();
	}
}
