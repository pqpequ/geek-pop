import type { APIRoute } from "astro";
import { STRAPI_DOMAIN } from "../../consts.ts";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	try {
		let data: { name?: string; email?: string; subject?: string; message?: string } = {};

		const contentType = request.headers.get("content-type") || "";
		if (contentType.includes("application/json")) {
			data = await request.json();
		} else if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
			const formData = await request.formData();
			data = {
				name: formData.get("name")?.toString() || "",
				email: formData.get("email")?.toString() || "",
				subject: formData.get("subject")?.toString() || "",
				message: formData.get("message")?.toString() || "",
			};
		} else {
			return new Response(JSON.stringify({ error: "Unsupported Content-Type" }), {
				status: 400,
				headers: { "Content-Type": "application/json" },
			});
		}

		const { name, email, subject, message } = data;

		// Validate payload fields
		if (!name || !name.trim()) {
			return new Response(JSON.stringify({ error: "El nombre es obligatorio." }), {
				status: 400,
				headers: { "Content-Type": "application/json" },
			});
		}
		if (!email || !email.trim() || !email.includes("@")) {
			return new Response(JSON.stringify({ error: "El correo electrónico es inválido." }), {
				status: 400,
				headers: { "Content-Type": "application/json" },
			});
		}
		if (!subject || !subject.trim()) {
			return new Response(JSON.stringify({ error: "El asunto es obligatorio." }), {
				status: 400,
				headers: { "Content-Type": "application/json" },
			});
		}
		if (!message || !message.trim()) {
			return new Response(JSON.stringify({ error: "El mensaje es obligatorio." }), {
				status: 400,
				headers: { "Content-Type": "application/json" },
			});
		}

		// Forward payload to Strapi
		const strapiUrl = process.env.STRAPI_URL || STRAPI_DOMAIN;
		const strapiToken = process.env.STRAPI_API_TOKEN;

		const headers: Record<string, string> = {
			"Content-Type": "application/json",
		};
		if (strapiToken) {
			headers["Authorization"] = `Bearer ${strapiToken}`;
		}

		try {
			const strapiRes = await fetch(`${strapiUrl}/api/contact-submissions`, {
				method: "POST",
				headers,
				body: JSON.stringify({
					data: {
						name: name.trim(),
						email: email.trim(),
						subject: subject.trim(),
						message: message.trim(),
					},
				}),
			});

			if (!strapiRes.ok) {
				const errorBody = await strapiRes.text();
				console.warn(`Strapi contact submission responded with status ${strapiRes.status}:`, errorBody);
			}
		} catch (strapiErr) {
			console.error("Failed to forward contact submission to Strapi:", strapiErr);
		}

		return new Response(JSON.stringify({ success: true }), {
			status: 200,
			headers: { "Content-Type": "application/json" },
		});
	} catch (err: any) {
		console.error("Error processing contact form:", err);
		return new Response(
			JSON.stringify({ error: err.message || "Error al procesar el mensaje" }),
			{
				status: 500,
				headers: { "Content-Type": "application/json" },
			}
		);
	}
};
