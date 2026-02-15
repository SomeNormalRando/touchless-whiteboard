import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs";
import drawHandLandmarks from "./drawHandLandmarks.js";
import isFingerRaised from "./isFingerRaised.js";
import {
	HAND_LANDMARK_INDICES,
} from "./util/constants.js";


const videoContainerElement = document.getElementById("video-container");
const videoElement = document.getElementById("webcam-video-stream");
const whiteboardCanvasElement = document.getElementById("whiteboard-canvas");
const whiteboardCtx = whiteboardCanvasElement.getContext("2d");
const fingerLandmarksCanvasElement = document.getElementById("finger-landmarks-canvas");
const fingerLandmarksCtx = fingerLandmarksCanvasElement.getContext("2d");

const debugInformationListElement = document.getElementById("debug-information-list");
window.debugInformation = new Map();

function findHandType(handedness, handType) {
	const foundHand = handedness.find((hand) => hand[0].categoryName === handType);
	return foundHand ? foundHand[0] : null;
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

async function doWebcamLoop(now) {
	videoContainerElement.style.borderColor = "black";
	const result = handLandmarker.detectForVideo(videoElement, now);

	fingerLandmarksCtx.clearRect(0, 0, fingerLandmarksCanvasElement.width, fingerLandmarksCanvasElement.height);

	if (result.handedness.length > 0) {
		// convert normalised landmark x- and y- coordinates (that range from 0 to 1) to canvas coordinates (that range from 0 to canvas width/height), while keeping the z-coordinate the same
		const landmarkCanvasCoords = [];
		for (const hand of result.landmarks) {
			landmarkCanvasCoords.push(hand.map((landmark) => [
				landmark.x * videoElement.videoWidth,
				landmark.y * videoElement.videoHeight,
				landmark.z,
			]));
		}
		drawHandLandmarks(landmarkCanvasCoords, fingerLandmarksCanvasElement);

		const rightHand = findHandType(result.handedness, "Right");
		// const leftHand = findHandType(result.handedness, "Left");

		if (rightHand) {
			if (isFingerRaised(
				result.landmarks[rightHand.index],
				HAND_LANDMARK_INDICES.INDEX_FINGER_MCP,
				HAND_LANDMARK_INDICES.INDEX_FINGER_PIP,
				HAND_LANDMARK_INDICES.INDEX_FINGER_DIP,
				HAND_LANDMARK_INDICES.INDEX_FINGER_TIP,
				"INDEX_FINGER",
			)) {
				videoContainerElement.style.borderColor = "blue";

				const [x, y] = landmarkCanvasCoords[rightHand.index][HAND_LANDMARK_INDICES.INDEX_FINGER_TIP];

				if (!lastX) lastX = x;
				if (!lastY) lastY = y;

				whiteboardCtx.beginPath();
				whiteboardCtx.moveTo(lastX, lastY);
				whiteboardCtx.lineTo(x, y);
				whiteboardCtx.lineWidth = 5;
				// whiteboardCtx.stroke();

				lastX = x;
				lastY = y;
			} else {
				lastX = null;
				lastY = null;
			}
		}
	}

	while (debugInformationListElement.firstChild) {
		debugInformationListElement.removeChild(debugInformationListElement.lastChild);
	}

	for (const [key, value] of window.debugInformation.entries()) {
		const li = document.createElement("li");
		li.textContent = `${key} : ${value}`;
		debugInformationListElement.appendChild(li);
	}

	window.debugInformation.clear();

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
