export function normaliseRangeToRange(value, oldMin, oldMax, newMin, newMax) {
	const oldRange = oldMax - oldMin;
	const newRange = newMax - newMin;
	return (((value - oldMin) * newRange) / oldRange) + newMin;
}

export function distanceBetweenPoints2D(x1, y1, x2, y2) {
	return Math.hypot(x2 - x1, y2 - y1);
}

export function distanceBetweenPoints3D(x1, y1, z1, x2, y2, z2) {
	return Math.hypot(x2 - x1, y2 - y1, z2 - z1);
}

export function angleBetweenThreePoints(pointB, pointWithAngle, pointC) {
	const AB = distanceBetweenPoints2D(pointWithAngle.x, pointWithAngle.y, pointB.x, pointB.y);
	const AC = distanceBetweenPoints2D(pointWithAngle.x, pointWithAngle.y, pointC.x, pointC.y);
	const BC = distanceBetweenPoints2D(pointB.x, pointB.y, pointC.x, pointC.y);

	// cosine rule
	return Math.acos((AB ** 2 + AC ** 2 - BC ** 2) / (2 * AB * AC));
}

export function angleBetweenThreePoints3D(pointB, pointWithAngle, pointC) {
	const AB = distanceBetweenPoints3D(pointWithAngle.x, pointWithAngle.y, pointWithAngle.z, pointB.x, pointB.y, pointB.z);
	const AC = distanceBetweenPoints3D(pointWithAngle.x, pointWithAngle.y, pointWithAngle.z, pointC.x, pointC.y, pointC.z);
	const BC = distanceBetweenPoints3D(pointB.x, pointB.y, pointB.z, pointC.x, pointC.y, pointC.z);

	// cosine rule
	return Math.acos((AB ** 2 + AC ** 2 - BC ** 2) / (2 * AB * AC));
}

export function toDecimalPlaces(value, decimalPlaces) {
	const multiplier = 10 ** decimalPlaces;
	return Math.round(value * multiplier) / multiplier;
}
