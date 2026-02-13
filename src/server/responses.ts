import { NextResponse } from 'next/server';

export function jsonNoStore<T>(body: T, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  headers.set('Cache-Control', 'no-store');
  return NextResponse.json(body, {
    ...init,
    headers,
  });
}

export function jsonError(message: string, status = 400) {
  return jsonNoStore({ error: message }, { status });
}
