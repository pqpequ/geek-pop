import type { APIRoute } from "astro";
import { STRAPI_DOMAIN } from "../../consts.ts";

export const prerender = false;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LENGTHS = {
	name: 120,
	email: 200,
	subject: 200,
	message: 5000,
} as const;
const STRAPI_TIMEOUT_MS = 20_000;
const RETRY_DELAY_MS = 2_000;
const TRANSIENT_STATUS_CODES = new Set([502, 503, 504]);
const UPSTREAM_ERROR_MESSAGE =
	"No pudimos enviar tu mensaje en este momento. Por favor, intentá nuevamente en unos minutos.";

function jsonResponse(body: Record<string, unknown>, status: number): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export const POST: APIRoute = async ({ request }) => {
	try {
		let data: {
			name?: unknown;
			email?: unknown;
			subject?: unknown;
			message?: unknown;
			website?: unknown;
		} = {};

		const contentType = request.headers.get("content-type") || "";
		if (contentType.includes("application/json")) {
			try {
				const parsed = await request.json();
				if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
					return jsonResponse({ error: "Formato de solicitud inválido." }, 400);
				}
				data = parsed as Record<string, unknown>;
			} catch {
				return jsonResponse({ error: "Formato de solicitud inválido." }, 400);
			}
		} else if (
			contentType.includes("application/x-www-form-urlencoded") ||
			contentType.includes("multipart/form-data")
		) {
			const formData = await request.formData();
			data = {
				name: formData.get("name")?.toString() || "",
				email: formData.get("email")?.toString() || "",
				subject: formData.get("subject")?.toString() || "",
				message: formData.get("message")?.toString() || "",
				website: formData.get("website")?.toString() || "",
			};
		} else {
			return jsonResponse({ error: "Unsupported Content-Type" }, 400);
		}

		// Anti-spam honeypot: silently accept without forwarding to Strapi
		const honeypot = typeof data.website === "string" ? data.website.trim() : "";
		if (honeypot.length > 0) {
			return jsonResponse({ success: true }, 200);
		}

		const name = typeof data.name === "string" ? data.name.trim() : "";
		const email = typeof data.email === "string" ? data.email.trim() : "";
		const subject = typeof data.subject === "string" ? data.subject.trim() : "";
		const message = typeof data.message === "string" ? data.message.trim() : "";

		// Validate payload fields
		if (!name) {
			return jsonResponse({ error: "El nombre es obligatorio." }, 400);
		}
		if (name.length > MAX_LENGTHS.name) {
			return jsonResponse(
				{ error: `El nombre no puede superar los ${MAX_LENGTHS.name} caracteres.` },
				400
			);
		}

		if (!email || !EMAIL_REGEX.test(email)) {
			return jsonResponse({ error: "El correo electrónico es inválido." }, 400);
		}
		if (email.length > MAX_LENGTHS.email) {
			return jsonResponse(
				{ error: `El correo electrónico no puede superar los ${MAX_LENGTHS.email} caracteres.` },
				400
			);
		}

		if (!subject) {
			return jsonResponse({ error: "El asunto es obligatorio." }, 400);
		}
		if (subject.length > MAX_LENGTHS.subject) {
			return jsonResponse(
				{ error: `El asunto no puede superar los ${MAX_LENGTHS.subject} caracteres.` },
				400
			);
		}

		if (!message) {
			return jsonResponse({ error: "El mensaje es obligatorio." }, 400);
		}
		if (message.length > MAX_LENGTHS.message) {
			return jsonResponse(
				{ error: `El mensaje no puede superar los ${MAX_LENGTHS.message} caracteres.` },
				400
			);
		}

		// Forward payload to Strapi with cold-start retry
		const strapiUrl = (process.env.STRAPI_URL || STRAPI_DOMAIN).replace(/\/+$/, "");
		const strapiToken = (
			process.env.STRAPI_API_TOKEN ||
			import.meta.env.STRAPI_API_TOKEN
		)?.trim();

		const headers: Record<string, string> = {
			"Content-Type": "application/json",
		};
		if (strapiToken) {
			headers["Authorization"] = `Bearer ${strapiToken}`;
		}

		const requestBody = JSON.stringify({
			data: {
				name,
				email,
				subject,
				message,
				submittedAt: new Date().toISOString(),
			},
		});

		for (let attempt = 1; attempt <= 2; attempt++) {
			try {
				const strapiRes = await fetch(`${strapiUrl}/api/contact-submissions`, {
					method: "POST",
					headers,
					body: requestBody,
					signal: AbortSignal.timeout(STRAPI_TIMEOUT_MS),
				});

				if (strapiRes.ok) {
					return jsonResponse({ success: true }, 200);
				}

				const errorBody = await strapiRes.text().catch(() => "");
				const isTransient = TRANSIENT_STATUS_CODES.has(strapiRes.status);
				console.error(
					`Strapi contact submission failed (attempt ${attempt}/2, status ${strapiRes.status}):`,
					errorBody.slice(0, 500)
				);

				if (isTransient && attempt < 2) {
					await sleep(RETRY_DELAY_MS);
					continue;
				}

				return jsonResponse({ error: UPSTREAM_ERROR_MESSAGE }, isTransient ? 503 : 502);
			} catch (strapiErr: unknown) {
				const errName = strapiErr instanceof Error ? strapiErr.name : "Error";
				const errMsg = strapiErr instanceof Error ? strapiErr.message : String(strapiErr);
				console.error(
					`Strapi contact submission request error (attempt ${attempt}/2, ${errName}):`,
					errMsg
				);

				if (attempt < 2) {
					await sleep(RETRY_DELAY_MS);
					continue;
				}

				return jsonResponse({ error: UPSTREAM_ERROR_MESSAGE }, 503);
			}
		}

		return jsonResponse({ error: UPSTREAM_ERROR_MESSAGE }, 502);
	} catch (err: unknown) {
		const errMsg = err instanceof Error ? err.message : String(err);
		console.error("Error processing contact form:", errMsg);
		return jsonResponse({ error: UPSTREAM_ERROR_MESSAGE }, 500);
	}
};
