import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs";

const HAND_LANDMARK_DOTS_DISPLAY_COLOUR = "red";
// const HAND_LANDMARK_DOTS_CONNECTIONS_DISPLAY_COLOUR = "green";
const HAND_LANDMARK_DOTS_RADIUS_SCALING_FACTOR = 20;
const HAND_LANDMARK_DOTS_MAX_RADIUS = 8;

const videoElement = document.getElementById("webcam-video-stream");
const whiteboardCanvasElement = document.getElementById("whiteboard-canvas");
const whiteboardCtx = whiteboardCanvasElement.getContext("2d");
const fingerLandmarksCanvasElement = document.getElementById("finger-landmarks-canvas");
const fingerLandmarksCtx = fingerLandmarksCanvasElement.getContext("2d");
const debugDisplay = document.getElementById("debug-display");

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

function landmarkToCanvasCoords(landmark, canvasWidth, canvasHeight) {
	return [
		landmark.x * canvasWidth,
		landmark.y * canvasHeight,
	];
}

/** turns any number into a value between 0 and 1 */
function sigmoid(x) {
	return Math.exp(x) / (1 + Math.exp(x));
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

async function doWebcamLoop() {
	const result = handLandmarker.detectForVideo(videoElement, performance.now());

	fingerLandmarksCtx.clearRect(0, 0, fingerLandmarksCanvasElement.width, fingerLandmarksCanvasElement.height);

	if (result.handedness.length > 0) {
		for (const hand of result.landmarks) {
			for (const landmarks of hand) {
				const [x, y] = landmarkToCanvasCoords(
					landmarks,
					fingerLandmarksCanvasElement.width,
					fingerLandmarksCanvasElement.height,
				);
				fingerLandmarksCtx.fillStyle = HAND_LANDMARK_DOTS_DISPLAY_COLOUR;
				fingerLandmarksCtx.beginPath();

				// when the landmark is closer to the camera than the wrist is, z will be negative
				// when the landmark is farther from the camera than the wrist is, z will be positive
				const normalisedZ = sigmoid(-landmarks.z * HAND_LANDMARK_DOTS_RADIUS_SCALING_FACTOR);
				const dotRadius = normalisedZ * HAND_LANDMARK_DOTS_MAX_RADIUS;
				fingerLandmarksCtx.arc(x, y, dotRadius, 0, 2 * Math.PI);
				fingerLandmarksCtx.fill();
			}
		}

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
				debugDisplay.innerText = JSON.stringify(result);

				// the coordinates in result.landmarks have been normalised to between 0 and 1
				const [x, y] = landmarkToCanvasCoords(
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
	}

	requestAnimationFrame(doWebcamLoop);
}

videoElement.addEventListener("loadeddata", () => {
	whiteboardCanvasElement.width = videoElement.videoWidth;
	whiteboardCanvasElement.height = videoElement.videoHeight;

	fingerLandmarksCanvasElement.width = videoElement.videoWidth;
	fingerLandmarksCanvasElement.height = videoElement.videoHeight;

	doWebcamLoop();
});
})();
