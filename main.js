import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs";

const videoElement = document.getElementById("webcam-video-stream");
const canvasElement = document.getElementById("canvas");
const ctx = canvasElement.getContext("2d");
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

	if (result.handedness.length > 0) {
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
				const x = indexFingerCoords.x * canvasElement.width;
				const y = indexFingerCoords.y * canvasElement.height;

				if (!lastX) lastX = x;
				if (!lastY) lastY = y;

				ctx.beginPath();
				ctx.moveTo(lastX, lastY);
				ctx.lineTo(x, y);
				ctx.lineWidth = 5;
				ctx.stroke();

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
					ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);
					leftHandEraseGestureFrames = 0;
				}
			}
		}
	}

	requestAnimationFrame(doWebcamLoop);
}

videoElement.addEventListener("loadeddata", () => {
	canvasElement.width = videoElement.videoWidth;
	canvasElement.height = videoElement.videoHeight;
	doWebcamLoop();
});
})();
