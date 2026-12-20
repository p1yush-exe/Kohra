/**
 * Anti-Spam Notification Guard (server-side mirror of client guard).
 * Rule: Only notify when someone wants to talk, and NEVER notify again and again
 * for the same sender while a request is active/pending or within the cooldown window.
 */
const DEFAULT_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes after dismiss/end

class AntiSpamGuard {
  constructor(cooldownMs = DEFAULT_COOLDOWN_MS) {
    this.cooldownMs = cooldownMs;
    /** @type {Map<string, { requestId: string, lastNotifiedAt: number, suppressedCount: number, status: string }>} */
    this.bySender = new Map();
  }

  /**
   * Decide whether a talk request from senderId should emit a notification.
   */
  evaluate(senderId, requestId, now = Date.now()) {
    const existing = this.bySender.get(senderId);

    // Active unread request from this exact sender -> suppress notification & increment counter
    if (existing && existing.status === 'pending') {
      existing.suppressedCount += 1;
      existing.lastSuppressedAt = now;
      return {
        shouldNotify: false,
        reason: 'already_pending_for_sender',
        suppressedCount: existing.suppressedCount,
        existingRequestId: existing.requestId,
      };
    }

    // Recently handled/dismissed within cooldown -> suppress repeat notification
    if (existing && now - existing.lastNotifiedAt < this.cooldownMs) {
      existing.suppressedCount += 1;
      existing.lastSuppressedAt = now;
      const retryAfterSec = Math.ceil((this.cooldownMs - (now - existing.lastNotifiedAt)) / 1000);
      return {
        shouldNotify: false,
        reason: 'sender_cooldown_active',
        suppressedCount: existing.suppressedCount,
        retryAfterSec,
        existingRequestId: existing.requestId,
      };
    }

    this.bySender.set(senderId, {
      requestId,
      lastNotifiedAt: now,
      suppressedCount: 0,
      status: 'pending',
    });

    return {
      shouldNotify: true,
      reason: 'first_talk_request',
      suppressedCount: 0,
      existingRequestId: requestId,
    };
  }

  markHandled(senderId, status = 'accepted') {
    const existing = this.bySender.get(senderId);
    if (existing) {
      existing.status = status;
    }
  }

  resetSender(senderId) {
    this.bySender.delete(senderId);
  }

  getStats() {
    let totalSuppressed = 0;
    const senders = [];
    for (const [senderId, info] of this.bySender.entries()) {
      totalSuppressed += info.suppressedCount;
      senders.push({ senderId, ...info });
    }
    return { totalSuppressed, cooldownMs: this.cooldownMs, senders };
  }
}

module.exports = { AntiSpamGuard };
