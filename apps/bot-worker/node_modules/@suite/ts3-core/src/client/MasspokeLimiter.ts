type QueueItem = {
  message: string;
};

export class MasspokeLimiter {
  private readonly burstSize: number;
  private readonly cooldownMs: number;
  private sentInWindow = 0;
  private coolingDown = false;
  private queue: QueueItem[] = [];

  constructor(burstSize: number, cooldownSec: number) {
    this.burstSize = burstSize;
    this.cooldownMs = cooldownSec * 1000;
  }

  enqueue(message: string) {
    this.queue.push({ message });
  }

  async drain(send: (message: string) => Promise<void>) {
    if (this.coolingDown) return;

    while (this.queue.length > 0) {
      if (this.sentInWindow >= this.burstSize) {
        this.coolingDown = true;
        await new Promise((resolve) => setTimeout(resolve, this.cooldownMs));
        this.sentInWindow = 0;
        this.coolingDown = false;
      }

      const next = this.queue.shift();
      if (!next) return;

      await send(next.message);
      this.sentInWindow += 1;
    }
  }
}