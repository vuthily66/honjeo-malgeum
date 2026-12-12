import type { ServerResponse } from 'node:http';

export function handleApiRequest(
  method: string,
  url: URL,
  env: Record<string, string | undefined>,
): Promise<Response | null>;

export function sendNodeResponse(res: ServerResponse, response: Response): Promise<void>;
