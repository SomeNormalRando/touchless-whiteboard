export function normaliseRangeToRange(value, oldMin, oldMax, newMin, newMax) {
	const oldRange = oldMax - oldMin;
	const newRange = newMax - newMin;
	return (((value - oldMin) * newRange) / oldRange) + newMin;
}

export function distanceBetweenPoints(x1, y1, x2, y2) {
	return Math.hypot(x2 - x1, y2 - y1);
}

export function angleAndDistancesBetweenThreePoints(pointB, pointWithAngle, pointC) {
	const AB = distanceBetweenPoints(pointWithAngle.x, pointWithAngle.y, pointB.x, pointB.y);
	const AC = distanceBetweenPoints(pointWithAngle.x, pointWithAngle.y, pointC.x, pointC.y);
	const BC = distanceBetweenPoints(pointB.x, pointB.y, pointC.x, pointC.y);

	// cosine rule
	return [
		Math.acos((AB ** 2 + AC ** 2 - BC ** 2) / (2 * AB * AC)),
		BC,
		AB,
		AC,
	];
}
