/* eslint-disable camelcase */
// import { distanceBetweenPoints, angleBetweenThreePoints } from "./util/functions.js";
import {
	distanceBetweenPoints2D,
	distanceBetweenPoints3D,
	angleBetweenThreePoints3D,
	toDecimalPlaces,
} from "./util/functions.js";
import {
	HAND_LANDMARK_INDICES,
	ANGLE_AT_INDEX_FINGER_MCP_THRESHOLD,
	ANGLE_AT_INDEX_FINGER_PIP_THRESHOLD,
	ANGLE_AT_INDEX_FINGER_DIP_THRESHOLD,
	FINGER_POINTING_UP_MCP_PIP_TO_MCP_TIP_DEPTH_DIFFERENCE_RATIO_THRESHOLD,
	DIP_DISTANCE_CONDITION_MULTIPLIER,
	TIP_DISTANCE_CONDITION_MULTIPLIER,
	FINGER_POINTING_DOWN_MCP_PIP_TO_MCP_TIP_DEPTH_DIFFERENCE_RATIO_THRESHOLD,
} from "./util/constants.js";

function isDistanceConditionMet(landmarks, MCP_index, PIP_index, DIP_index, TIP_index) {
	const MCP_PIP_distance = distanceBetweenPoints2D(
		landmarks[MCP_index].x,
		landmarks[MCP_index].y,
		landmarks[PIP_index].x,
		landmarks[PIP_index].y,
	);
	const MCP_DIP_distance = distanceBetweenPoints2D(
		landmarks[MCP_index].x,
		landmarks[MCP_index].y,
		landmarks[DIP_index].x,
		landmarks[DIP_index].y,
	);
	const MCP_TIP_distance = distanceBetweenPoints2D(
		landmarks[MCP_index].x,
		landmarks[MCP_index].y,
		landmarks[TIP_index].x,
		landmarks[TIP_index].y,
	);

	return MCP_PIP_distance < MCP_DIP_distance
	&& MCP_PIP_distance < MCP_TIP_distance
	&& MCP_DIP_distance < MCP_TIP_distance;
}

function isDepthConditionMet(landmarks, MCP_index, PIP_index, DIP_index, TIP_index) {
	const MCP_depth = landmarks[MCP_index].z;
	const PIP_depth = landmarks[PIP_index].z;
	const DIP_depth = landmarks[DIP_index].z;
	const TIP_depth = landmarks[TIP_index].z;

	return MCP_depth > PIP_depth
	&& PIP_depth > DIP_depth
	&& PIP_depth > TIP_depth;
}

function isDepthRatioConditionMet(landmarks, MCP_index, PIP_index, DIP_index, TIP_index, isfingerPointingUp) {
	const MCP_depth = landmarks[MCP_index].z;
	const PIP_depth = landmarks[PIP_index].z;
	// const DIP_depth = landmarks[DIP_index].z;
	const TIP_depth = landmarks[TIP_index].z;

	window.debugInformation.set("MCP depth", toDecimalPlaces(MCP_depth, 4));
	window.debugInformation.set("PIP depth", toDecimalPlaces(PIP_depth, 4));
	window.debugInformation.set("TIP depth", toDecimalPlaces(TIP_depth, 4));

	const MCP_PIP_depthDifference = MCP_depth - PIP_depth;
	const MCP_TIP_depthDifference = MCP_depth - TIP_depth;

	// window.debugInformation.set("depth difference between MCP and PIP", MCP_PIP_depthDifference);
	// window.debugInformation.set("depth difference between MCP and TIP", MCP_TIP_depthDifference);

	const ratio = MCP_TIP_depthDifference / MCP_PIP_depthDifference;

	window.debugInformation.set("MCP-PIP : MCP-TIP depth difference ratio", `1 : ${toDecimalPlaces(ratio, 4)}`);

	if (isfingerPointingUp) {
		return ratio > FINGER_POINTING_UP_MCP_PIP_TO_MCP_TIP_DEPTH_DIFFERENCE_RATIO_THRESHOLD;
	}
	return ratio > FINGER_POINTING_DOWN_MCP_PIP_TO_MCP_TIP_DEPTH_DIFFERENCE_RATIO_THRESHOLD;
}

function areAngleConditionsMet(landmarks, MCPIndex, PIPIndex, DIPIndex, TIPIndex) {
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

	// window.debugInformation.set(`angle at ${fingerName}_MCP`, toDecimalPlaces(angleAtMCP, 4));
	window.debugInformation.set("angle at PIP", toDecimalPlaces(angleAtPIP, 4));
	window.debugInformation.set("angle at DIP", toDecimalPlaces(angleAtDIP, 4));

	return angleAtPIP > ANGLE_AT_INDEX_FINGER_PIP_THRESHOLD
	&& angleAtDIP > ANGLE_AT_INDEX_FINGER_DIP_THRESHOLD;
}

export default function isFingerRaised(landmarks, MCPIndex, PIPIndex, DIPIndex, TIPIndex, fingerName) {
	console.log(landmarks);

	const isfingerPointingUp = landmarks[TIPIndex].y < landmarks[MCPIndex].y
	&& landmarks[DIPIndex].y < landmarks[MCPIndex].y
	&& landmarks[PIPIndex].y < landmarks[MCPIndex].y;

	const angleConditions = areAngleConditionsMet(landmarks, MCPIndex, PIPIndex, DIPIndex, TIPIndex);
	const distanceCondition = isDistanceConditionMet(landmarks, MCPIndex, PIPIndex, DIPIndex, TIPIndex);
	const depthCondition = isDepthConditionMet(landmarks, MCPIndex, PIPIndex, DIPIndex, TIPIndex, isfingerPointingUp);
	const depthRatioCondition = isDepthRatioConditionMet(landmarks, MCPIndex, PIPIndex, DIPIndex, TIPIndex, isfingerPointingUp);

	window.debugInformation.set("---", "---");
	window.debugInformation.set(`angle condition met for ${fingerName}`, angleConditions);
	window.debugInformation.set(`distance condition met for ${fingerName}`, distanceCondition);
	window.debugInformation.set(`depth condition met for ${fingerName}`, depthCondition);
	window.debugInformation.set(`depth ratio condition met for ${fingerName}`, depthRatioCondition);

	if (isfingerPointingUp) {
		return angleConditions && depthCondition && depthRatioCondition;
	}
	return depthCondition && depthRatioCondition;
}
