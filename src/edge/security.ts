/** What public/_headers gives static files, for the responses the Worker makes. */
export const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // No includeSubDomains: other tavis.live hosts (mail, partnerships, the app's betas) still answer over plain HTTP.
  "Strict-Transport-Security": "max-age=31536000",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": "frame-ancestors 'self'",
};

/** A copy of the response with the security headers, keeping a header it already has (EmDash sets its own CSP on the
    admin). A copy because a redirect or a fetched response has immutable headers, so the caller may change the copy's.
    A WebSocket upgrade (co-editing) passes as it is. */
export function secured(response: Response): Response {
  if (response.status === 101) return response;
  const copy = new Response(response.body, response);
  for (const [name, value] of Object.entries(securityHeaders)) if (!copy.headers.has(name)) copy.headers.set(name, value);
  return copy;
}
