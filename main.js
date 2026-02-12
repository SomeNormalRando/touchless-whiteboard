import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs";

const HAND_LANDMARK_DOTS_DISPLAY_COLOUR = "red";
const HAND_LANDMARK_DOTS_MIN_RADIUS = 1;
const HAND_LANDMARK_DOTS_MAX_RADIUS = 6;
const HAND_LANDMARK_DOTS_CONNECTIONS_DISPLAY_COLOUR = "lightgreen";
const HAND_LANDMARK_DOTS_CONNECTIONS_LINE_WIDTH = 2;

const HAND_LANDMARK_CONNECTION_INDICES = [
	[0, 1], [1, 2], [2, 3], [3, 4], // thumb
	[5, 6], [6, 7], [7, 8], // index finger
	[9, 10], [10, 11], [11, 12], // middle finger
	[13, 14], [14, 15], [15, 16], // ring finger
	[0, 17], [17, 18], [18, 19], [19, 20], // pinky

	[2, 5], [5, 9], [9, 13], [13, 17], // palm base connections
];

const videoElement = document.getElementById("webcam-video-stream");
const whiteboardCanvasElement = document.getElementById("whiteboard-canvas");
const whiteboardCtx = whiteboardCanvasElement.getContext("2d");
const fingerLandmarksCanvasElement = document.getElementById("finger-landmarks-canvas");
const fingerLandmarksCtx = fingerLandmarksCanvasElement.getContext("2d");

function findHandType(handedness, handType) {
	return handedness.find((hand) => hand[0].categoryName === handType);
}

function isXFingerRaised(handLandmarks, finger) {
	const h = handLandmarks;
	switch (finger) {
	case "thumb":
		return h[1].y > h[4].y;
	case "index":
		return h[6].y > h[8].y;
	case "middle":
		return h[9].y > h[12].y;
	case "ring":
		return h[13].y > h[16].y;
	case "pinky":
		return h[17].y > h[20].y;
	default:
		return TypeError("Invalid finger type");
	}
}

function normaliseRangeToRange(value, oldMin, oldMax, newMin, newMax) {
	const oldRange = oldMax - oldMin;
	const newRange = newMax - newMin;
	return (((value - oldMin) * newRange) / oldRange) + newMin;
}

function drawLineBetweenPoints(ctx, colour, lineWidth, x1, y1, x2, y2) {
	ctx.strokeStyle = colour;
	ctx.lineWidth = lineWidth;

	ctx.beginPath();
	ctx.moveTo(x1, y1);
	ctx.lineTo(x2, y2);
	ctx.stroke();
}

function drawConnectionsBetweenLandmarks(ctx, hand) {
	ctx.strokeStyle = HAND_LANDMARK_DOTS_CONNECTIONS_DISPLAY_COLOUR;
	ctx.lineWidth = HAND_LANDMARK_DOTS_CONNECTIONS_LINE_WIDTH;

	ctx.beginPath();

	for (const [startIndex, endIndex] of HAND_LANDMARK_CONNECTION_INDICES) {
		ctx.moveTo(hand[startIndex][0], hand[startIndex][1]);
		ctx.lineTo(hand[endIndex][0], hand[endIndex][1]);
	}
	ctx.stroke();
}


function drawHandLandmarks(landmarks, canvasElement) {
	// convert normalised landmark x- and y- coordinates (that range from 0 to 1) to canvas coordinates (that range from 0 to canvas width/height), while keeping the z-coordinate the same
	const landmarkCanvasCoords = [];
	for (const hand of landmarks) {
		landmarkCanvasCoords.push(hand.map((landmark) => [
			landmark.x * canvasElement.width,
			landmark.y * canvasElement.height,
			landmark.z,
		]));
	}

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

			// ctx.arc(Math.floor(landmark[0]), Math.floor(landmark[1]), dotRadius, 0, 2 * Math.PI);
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

	const t3 = performance.now();
	// console.log(t2 - t1, t3 - t2);
}
(async () => {
const vision = await FilesetResolver.forVisionTasks(
	// path/to/wasm/root
	"https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm",
);
const handLandmarker = await HandLandmarker.createFromOptions(
	vision,
	{
		baseOptions: {
			modelAssetPath: "hand_landmarker.task",
		},
		numHands: 2,
		runningMode: "video",
	},
);

const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
videoElement.srcObject = videoStream;
videoElement.play();

let lastX = null;
let lastY = null;

let leftHandEraseGestureFrames = 0;

async function doWebcamLoop(now) {
	const result = handLandmarker.detectForVideo(videoElement, now);

	fingerLandmarksCtx.clearRect(0, 0, fingerLandmarksCanvasElement.width, fingerLandmarksCanvasElement.height);

	if (result.handedness.length > 0) {
		drawHandLandmarks(result.landmarks, fingerLandmarksCanvasElement);

		/*
		const rightHand = findHandType(result.handedness, "Right");
		const leftHand = findHandType(result.handedness, "Left");

		if (rightHand) {
			if (isXFingerRaised(result.landmarks[rightHand[0].index], "index")
				&& !isXFingerRaised(result.landmarks[rightHand[0].index], "middle")
				&& !isXFingerRaised(result.landmarks[rightHand[0].index], "ring")
				&& !isXFingerRaised(result.landmarks[rightHand[0].index], "pinky")) {
				// the tip of the index finger is the 8th element
				// see https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/index#models
				const indexFingerCoords = result.landmarks[rightHand[0].index][8];

				// the coordinates in result.landmarks have been normalised to between 0 and 1
				const [x, y] = normalisedLandmarkCoordsToCanvasCoords(
					indexFingerCoords,
					whiteboardCanvasElement.width,
					whiteboardCanvasElement.height,
				);

				if (!lastX) lastX = x;
				if (!lastY) lastY = y;

				whiteboardCtx.beginPath();
				whiteboardCtx.moveTo(lastX, lastY);
				whiteboardCtx.lineTo(x, y);
				whiteboardCtx.lineWidth = 5;
				whiteboardCtx.stroke();

				lastX = x;
				lastY = y;
			} else {
				lastX = null;
				lastY = null;
			}
		}

		if (leftHand) {
			const index = rightHand ? leftHand[0].index : 0;
			if (isXFingerRaised(result.landmarks[index], "thumb")
				&& isXFingerRaised(result.landmarks[index], "index")
				&& isXFingerRaised(result.landmarks[index], "middle")
				&& isXFingerRaised(result.landmarks[index], "ring")
				&& isXFingerRaised(result.landmarks[index], "pinky")
			) {
				leftHandEraseGestureFrames += 1;
				if (leftHandEraseGestureFrames > 8) {
					whiteboardCtx.clearRect(0, 0, whiteboardCanvasElement.width, whiteboardCanvasElement.height);
					leftHandEraseGestureFrames = 0;
				}
			}
		}
		*/
	}

	videoElement.requestVideoFrameCallback(doWebcamLoop);
}

videoElement.addEventListener("loadeddata", () => {
	whiteboardCanvasElement.width = videoElement.videoWidth;
	whiteboardCanvasElement.height = videoElement.videoHeight;

	fingerLandmarksCanvasElement.width = videoElement.videoWidth;
	fingerLandmarksCanvasElement.height = videoElement.videoHeight;

	doWebcamLoop();
});
})();
