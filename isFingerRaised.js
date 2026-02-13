// import { distanceBetweenPoints, angleBetweenThreePoints } from "./util/functions.js";
import { distanceBetweenPoints3D, angleBetweenThreePoints3D, toDecimalPlaces } from "./util/functions.js";
import {
	HAND_LANDMARK_INDICES,
	ANGLE_AT_INDEX_FINGER_MCP_THRESHOLD,
	ANGLE_AT_INDEX_FINGER_PIP_THRESHOLD,
	ANGLE_AT_INDEX_FINGER_DIP_THRESHOLD,
	DIP_DISTANCE_CONDITION_MULTIPLIER,
	TIP_DISTANCE_CONDITION_MULTIPLIER,
} from "./util/constants.js";

export default function isFingerRaised(landmarks, MCPIndex, PIPIndex, DIPIndex, TIPIndex, fingerName) {
	console.log(landmarks)
	const angleAtMCP = angleBetweenThreePoints3D(
		landmarks[HAND_LANDMARK_INDICES.WRIST],
		landmarks[MCPIndex],
		landmarks[PIPIndex],
	);
	const angleAtPIP = angleBetweenThreePoints3D(
		landmarks[MCPIndex],
		landmarks[PIPIndex],
		landmarks[DIPIndex],
	);
	const angleAtDIP = angleBetweenThreePoints3D(
		landmarks[PIPIndex],
		landmarks[DIPIndex],
		landmarks[TIPIndex],
	);

	const distanceFromWristToMCP = distanceBetweenPoints3D(
		landmarks[HAND_LANDMARK_INDICES.WRIST].x,
		landmarks[HAND_LANDMARK_INDICES.WRIST].y,
		landmarks[HAND_LANDMARK_INDICES.WRIST].z,
		landmarks[MCPIndex].x,
		landmarks[MCPIndex].y,
		landmarks[MCPIndex].z,
	);
	const distanceFromMCPtoTIP = distanceBetweenPoints3D(
		landmarks[MCPIndex].x,
		landmarks[MCPIndex].y,
		landmarks[MCPIndex].z,
		landmarks[TIPIndex].x,
		landmarks[TIPIndex].y,
		landmarks[TIPIndex].z,
	);
	const distanceFromMCPtoDIP = distanceBetweenPoints3D(
		landmarks[MCPIndex].x,
		landmarks[MCPIndex].y,
		landmarks[MCPIndex].z,
		landmarks[DIPIndex].x,
		landmarks[DIPIndex].y,
		landmarks[DIPIndex].z,
	);

	const angleAtPIPandDIPCondition = angleAtPIP > ANGLE_AT_INDEX_FINGER_PIP_THRESHOLD
	&& angleAtDIP > ANGLE_AT_INDEX_FINGER_DIP_THRESHOLD;
	const angleCondition = angleAtMCP > ANGLE_AT_INDEX_FINGER_MCP_THRESHOLD
	&& angleAtPIPandDIPCondition;


	const distanceCondition = distanceFromMCPtoDIP < distanceFromWristToMCP * DIP_DISTANCE_CONDITION_MULTIPLIER
	&& distanceFromMCPtoTIP < distanceFromWristToMCP * TIP_DISTANCE_CONDITION_MULTIPLIER
	&& angleAtPIPandDIPCondition;

	/*
	const fingerPointingDownwardsDirectionCondition = (
		landmarks[MCPIndex].y < landmarks[PIPIndex].y
		&& landmarks[PIPIndex].y < landmarks[DIPIndex].y
		&& landmarks[DIPIndex].y < landmarks[TIPIndex].y
		&& angleAtPIPandDIPCondition
	);
	const fingerPointingUpwardsDirectionCondition = (
		landmarks[MCPIndex].y > landmarks[PIPIndex].y
		&& landmarks[PIPIndex].y > landmarks[DIPIndex].y
		&& landmarks[DIPIndex].y > landmarks[TIPIndex].y
	);
	*/

	window.debugInformation.set(`angle at ${fingerName}_MCP`, toDecimalPlaces(angleAtMCP, 4));
	window.debugInformation.set(`angle at ${fingerName}_PIP`, toDecimalPlaces(angleAtPIP, 4));
	window.debugInformation.set(`angle at ${fingerName}_DIP`, toDecimalPlaces(angleAtDIP, 4));

	window.debugInformation.set(`distance from wrist to ${fingerName}_MCP`, toDecimalPlaces(distanceFromWristToMCP, 4));
	window.debugInformation.set(`distance from ${fingerName}_MCP to ${fingerName}_TIP`, toDecimalPlaces(distanceFromMCPtoTIP, 4));
	window.debugInformation.set(`distance from ${fingerName}_MCP to ${fingerName}_DIP`, toDecimalPlaces(distanceFromMCPtoDIP, 4));

	window.debugInformation.set("---", "---");

	window.debugInformation.set("---", "---");
	window.debugInformation.set(`angle condition met for ${fingerName}`, angleCondition);
	window.debugInformation.set(`distance condition met for ${fingerName}`, distanceCondition);

	return angleCondition || distanceCondition;
}
