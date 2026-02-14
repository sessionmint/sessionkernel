import { appIdSchema } from '@/kernel/validation';
import { applyExpiryTransaction, ensureSnapshot } from '@/server/firestore';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ appId: string }> },
) {
  const { appId: rawAppId } = await params;
  const appId = appIdSchema.parse(rawAppId);
  await ensureSnapshot(appId);
  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const send = async () => {
        if (closed) {
          return;
        }
        try {
          const snapshot = await applyExpiryTransaction(appId, Date.now());
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(snapshot)}\n\n`),
          );
        } catch (error) {
          const message = (error as Error).message;
          controller.enqueue(
            encoder.encode(`event: error\ndata: ${JSON.stringify({ error: message })}\n\n`),
          );
        }
      };

      void send();
      const interval = setInterval(send, 15000);
      const timeout = setTimeout(() => {
        closed = true;
        clearInterval(interval);
        controller.close();
      }, 55000);

      request.signal.addEventListener('abort', () => {
        closed = true;
        clearInterval(interval);
        clearTimeout(timeout);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
    },
  });
}
