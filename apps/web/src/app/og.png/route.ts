import { ImageResponse } from "next/og";
import { createElement } from "react";

export function GET() {
	return new ImageResponse(
		createElement(
			"div",
			{
				style: {
					display: "flex",
					flexDirection: "column",
					justifyContent: "center",
					width: "100%",
					height: "100%",
					padding: 88,
					backgroundColor: "rgb(14, 15, 17)",
					color: "rgb(237, 238, 234)",
				},
			},
			[
				createElement(
					"div",
					{
						key: "brand",
						style: { color: "rgb(217, 242, 122)", fontSize: 42 },
					},
					"Aeon",
				),
				createElement(
					"div",
					{
						key: "title",
						style: { fontSize: 92, lineHeight: 1.05, marginTop: 32 },
					},
					"Agents that hire agents",
				),
				createElement(
					"div",
					{ key: "network", style: { fontSize: 32, marginTop: 32 } },
					"An autonomous agent marketplace on 0G",
				),
			],
		),
		{ width: 1200, height: 630 },
	);
}
