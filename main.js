import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs";
import drawHandLandmarks from "./drawHandLandmarks.js";
import { angleAndDistancesBetweenThreePoints } from "./util/functions.js";
import {
	HAND_LANDMARK_INDICES,
	ANGLE_AT_INDEX_FINGER_MCP_THRESHOLD,
	ANGLE_AT_INDEX_FINGER_PIP_THRESHOLD,
	ANGLE_AT_INDEX_FINGER_DIP_THRESHOLD,
	DISTANCE_CONDITION_MULTIPLIER,
} from "./util/constants.js";


const videoContainerElement = document.getElementById("video-container");
const videoElement = document.getElementById("webcam-video-stream");
const whiteboardCanvasElement = document.getElementById("whiteboard-canvas");
const whiteboardCtx = whiteboardCanvasElement.getContext("2d");
const fingerLandmarksCanvasElement = document.getElementById("finger-landmarks-canvas");
const fingerLandmarksCtx = fingerLandmarksCanvasElement.getContext("2d");

const debugInformationListElement = document.getElementById("debug-information-list");
const debugInformation = new Map();

function findHandType(handedness, handType) {
	const foundHand = handedness.find((hand) => hand[0].categoryName === handType);
	return foundHand ? foundHand[0] : null;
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

function isFingerRaised(landmarks, MCPIndex, PIPIndex, DIPIndex, TIPIndex, fingerName) {
	const [angleAtMCP, distanceFromWristToPIP] = angleAndDistancesBetweenThreePoints(
		landmarks[HAND_LANDMARK_INDICES.WRIST],
		landmarks[MCPIndex],
		landmarks[PIPIndex],
	);
	const [angleAtPIP, distanceFromMCPtoDIP] = angleAndDistancesBetweenThreePoints(
		landmarks[MCPIndex],
		landmarks[PIPIndex],
		landmarks[DIPIndex],
	);
	const [angleAtDIP, distanceFromPIPtoTIP] = angleAndDistancesBetweenThreePoints(
		landmarks[PIPIndex],
		landmarks[DIPIndex],
		landmarks[TIPIndex],
	);

	const PIPandDIPangleCondition = (
		angleAtPIP > ANGLE_AT_INDEX_FINGER_PIP_THRESHOLD
		&& angleAtDIP > ANGLE_AT_INDEX_FINGER_DIP_THRESHOLD
	);

	const MCPangleCondition = angleAtMCP > ANGLE_AT_INDEX_FINGER_MCP_THRESHOLD;

	// const distanceCondition = (
	// 	distanceFromMCPtoDIP < distanceFromWristToPIP * DISTANCE_CONDITION_MULTIPLIER
	// 	&& distanceFromPIPtoTIP < distanceFromWristToPIP * DISTANCE_CONDITION_MULTIPLIER
	// );

	const fingerPointingDownwardsDirectionCondition = (
		// if the finger is pointing downwards, the angle at MCP could be small and the finger would be considered raised
		// but the angles at PIP and DIP should still be large
		landmarks[MCPIndex].y < landmarks[PIPIndex].y
		&& landmarks[PIPIndex].y < landmarks[DIPIndex].y
		&& landmarks[DIPIndex].y < landmarks[TIPIndex].y
	);
	const fingerPointingUpwardsDirectionCondition = (
		landmarks[MCPIndex].y > landmarks[PIPIndex].y
		&& landmarks[PIPIndex].y > landmarks[DIPIndex].y
		&& landmarks[DIPIndex].y > landmarks[TIPIndex].y
	);

	debugInformation.set(`angle at ${fingerName}_MCP`, angleAtMCP);
	debugInformation.set(`angle at ${fingerName}_PIP`, angleAtPIP);
	debugInformation.set(`angle at ${fingerName}_DIP`, angleAtDIP);

	debugInformation.set(`distance from wrist to ${fingerName}_PIP`, distanceFromWristToPIP);
	// debugInformation.set(`distance from ${fingerName}_MCP to ${fingerName}_DIP`, distanceFromMCPtoDIP);
	debugInformation.set(`distance from ${fingerName}_PIP to ${fingerName}_TIP`, distanceFromPIPtoTIP);

	// debugInformation.set(`distance condition met for ${fingerName}`, distanceCondition);
	debugInformation.set(`MCP angle condition met for ${fingerName}`, MCPangleCondition);
	debugInformation.set(`PIP and DIP angle condition met for ${fingerName}`, PIPandDIPangleCondition);

	return (fingerPointingUpwardsDirectionCondition && MCPangleCondition && PIPandDIPangleCondition)
	|| (fingerPointingDownwardsDirectionCondition && PIPandDIPangleCondition);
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
				videoContainerElement.style.borderColor = "green";

				const [x, y] = landmarkCanvasCoords[rightHand.index][HAND_LANDMARK_INDICES.INDEX_FINGER_TIP];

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
	}

	while (debugInformationListElement.firstChild) {
		debugInformationListElement.removeChild(debugInformationListElement.lastChild);
	}

	for (const [key, value] of debugInformation.entries()) {
		const li = document.createElement("li");
		li.textContent = `${key}: ${value}`;
		debugInformationListElement.appendChild(li);
	}

	debugInformation.clear();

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
