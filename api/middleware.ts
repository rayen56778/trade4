
import type { VercelRequest, VercelResponse, VercelApiHandler } from '@vercel/node';

/**
 * A middleware function that adds CORS headers to the response.
 * This allows the frontend application to make requests to the API endpoints
 * when they are hosted on different origins (a common case in Vercel deployments).
 * @param handler The Vercel API handler to wrap.
 * @returns A new handler that includes CORS headers.
 */
export const withCors = (handler: VercelApiHandler) => async (req: VercelRequest, res: VercelResponse): Promise<void> => {
  // Allow requests from any origin. For more security, you could restrict this
  // to your frontend's production URL, e.g., 'https://your-app-name.vercel.app'.
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // Define the allowed HTTP methods.
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
  
  // Define the allowed headers for requests.
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  // Handle pre-flight requests (OPTIONS method).
  // The browser sends this automatically before the actual request to check CORS policy.
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // If it's not a pre-flight request, proceed with the original handler.
  await handler(req, res);
};